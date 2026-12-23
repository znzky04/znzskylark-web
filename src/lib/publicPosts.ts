import { useSyncExternalStore } from 'react'
import type { JSONContent } from '@tiptap/core'
import type { NoteCategoryId } from '../content/site'
import { encodeDraftAssets, notesDb, referencedAssetIds, type LocalNote } from './localNotes'

const endpoint = '/api/private-notes/public/posts'
const keyPrefix = 'znzskylark:post-edit:'
const uuid = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/
export type PostScope = 'journal' | 'reflections' | 'messages'
export type PostSummary = {
  id: string; slug: string; rev: number; category: NoteCategoryId; title: string
  plainText: string; createdAt: string; updatedAt: string; pinnedAt: string | null
}
export type PublicPost = PostSummary & { content: JSONContent }
type PublicPostDetail = { post: PublicPost; canPin: boolean; canDelete: boolean }
type Snapshot = { posts: PostSummary[]; status: 'loading' | 'ready' | 'error' }

function postStore(scope: PostScope) {
  let snapshot: Snapshot = { posts: [], status: 'loading' }
  const listeners = new Set<() => void>()
  let generation = 0
  async function refresh() {
    const current = ++generation
    const posts: PostSummary[] = []
    let cursor: string | null = null
    try {
      do {
        const query = new URLSearchParams({ category: scope })
        if (cursor) query.set('cursor', cursor)
        const res = await fetch(endpoint + '?' + query, { cache: 'no-store' })
        if (!res.ok) throw new Error()
        const page = await res.json() as { posts: PostSummary[]; nextCursor: string | null }
        if (current !== generation) return
        posts.push(...page.posts)
        cursor = page.nextCursor
      } while (cursor)
      snapshot = { posts, status: 'ready' }
    } catch {
      if (current !== generation) return
      snapshot = { ...snapshot, status: 'error' }
    }
    listeners.forEach(notify => notify())
  }
  return {
    subscribe(notify: () => void) {
      listeners.add(notify)
      if (listeners.size === 1) {
        void refresh()
        window.addEventListener('focus', refresh)
        window.addEventListener('online', refresh)
      }
      return () => {
        listeners.delete(notify)
        if (!listeners.size) {
          window.removeEventListener('focus', refresh)
          window.removeEventListener('online', refresh)
        }
      }
    },
    get: () => snapshot,
    refresh,
    invalidate() { if (listeners.size) void refresh() },
  }
}
const stores = { journal: postStore('journal'), reflections: postStore('reflections'), messages: postStore('messages') }

export function usePublicPosts(scope: PostScope = 'journal') {
  return useSyncExternalStore(stores[scope].subscribe, stores[scope].get)
}
export function refreshPublicPosts(scope: PostScope = 'journal') { return stores[scope].refresh() }

export async function fetchPublicPost(category: string, id: string): Promise<PublicPostDetail | undefined> {
  if (!uuid.test(id)) return undefined
  const res = await fetch(endpoint + '/' + id + '?' + new URLSearchParams({ category }), { cache: 'no-store' })
  if (res.status === 404) return undefined
  if (!res.ok) throw new Error('暂时无法读取公开文章。')
  const detail = await res.json() as PublicPostDetail
  return detail.post.category === category ? detail : undefined
}

function readEditKey(id: string) {
  try { return localStorage.getItem(keyPrefix + id) } catch { return null }
}
export function hasPostEditKey(id: string) { return Boolean(readEditKey(id)) }

async function send(path: string, method: string, body: object) {
  const res = await fetch(endpoint + path, {
    method, credentials: 'same-origin', cache: 'no-store',
    headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  })
  if (!res.ok) {
    const pin = path.endsWith('/pin')
    if (pin && res.status === 403) throw new Error('只有站主已配对的设备可以更改置顶状态，请检查配对状态。')
    const message: Record<number, string> = {
      400: pin ? '无法更改置顶状态，请刷新后重试。' : '请检查标题、正文和图片格式。',
      403: path.endsWith('/delete') ? '只有站主已配对的设备可以删除公开记录，请检查私稿同步中的配对状态。' : '请使用发表时的浏览器或站主已配对的设备操作。',
      404: '公开文章已移除。', 409: '公开版本已发生变化。请刷新后查看最新版本，再决定如何更新。',
      413: '图文超过单篇 8 MiB 的上限，请缩小图片后重试。', 429: '操作过于频繁，请稍后再试。',
      507: '服务器的公开文章空间已满。',
    }
    throw new Error(message[res.status] || '暂时无法连接公开文章服务，请稍后重试。')
  }
  Object.values(stores).forEach(store => store.invalidate())
  return res
}

async function publicContent(note: LocalNote) {
  const tree = structuredClone(note.content)
  const ids = [...referencedAssetIds(tree)]
  const records = await notesDb.assets.bulkGet(ids)
  const encoded = await encodeDraftAssets(records.filter(asset => asset?.noteId === note.id).filter(asset => asset !== undefined))
  const images = new Map(encoded.map(asset => [asset.id, asset.dataUrl]))
  function embed(node: JSONContent) {
    if (node.type === 'image') {
      const attrs = node.attrs || {}
      const src = images.get(attrs.assetId) ?? attrs.src
      if (typeof src !== 'string' || !/^data:image\/(jpeg|png|webp|gif);base64,/i.test(src)) throw new Error('这篇草稿有未保存在本机的图片，请重新插入图片后发表。')
      node.attrs = { src, alt: attrs.alt, title: attrs.title }
    }
    node.content?.forEach(embed)
  }
  embed(tree)
  return tree
}

export async function publishPublicPost(note: LocalNote) {
  const previous = note.publicPost
  // Imported old drafts may use a non-UUID identifier. Keep retries on the same public post.
  let id = previous?.id ?? note.id
  if (!uuid.test(id)) {
    const mapping = 'znzskylark:public-id:' + note.id
    id = localStorage.getItem(mapping) || crypto.randomUUID()
    localStorage.setItem(mapping, id)
  }
  let editKey = readEditKey(id)
  if (!previous && !editKey) {
    editKey = Array.from(crypto.getRandomValues(new Uint8Array(32)), byte => byte.toString(16).padStart(2, '0')).join('')
    localStorage.setItem(keyPrefix + id, editKey)
  }
  const res = await send(previous ? '/' + id : '', previous ? 'PUT' : 'POST', {
    id, editKey, baseRev: previous?.rev, category: note.category, title: note.title,
    content: await publicContent(note),
  })
  return (await res.json() as { post: PublicPost }).post
}

export async function deletePublicPost(post: PostSummary) {
  await send('/' + post.id + '/delete', 'POST', { baseRev: post.rev })
}

export async function setPublicPin(note: PostSummary, pinned: boolean) {
  const res = await send('/' + note.id + '/pin', 'POST', { pinned, baseRev: note.rev })
  return (await res.json() as { pinnedAt: string | null }).pinnedAt
}
