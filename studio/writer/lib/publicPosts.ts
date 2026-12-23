import { useSyncExternalStore } from 'react'
import { t } from '../i18n'
import type { JSONContent } from '@tiptap/core'
import type { NoteCategoryId } from '../content/site'
import { encodeDraftAssets, notesDb, referencedAssetIds, type LocalNote } from './localNotes'

const endpoint = '/api/private-notes/public/posts'
const keyPrefix = 'znzskylark:post-edit:'
const uuid = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/
export type PostScope = 'journal' | 'reflections' | 'messages'
export type PostSummary = {
  id: string; slug: string; rev: number; category: NoteCategoryId; title: string
  plainText: string; createdAt: string; updatedAt: string; pinnedAt?: string | null
}
export type PublicPost = PostSummary & { content: JSONContent }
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
      snapshot = { posts: snapshot.posts, status: 'error' }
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

export async function fetchPublicPost(category: string, id: string): Promise<PublicPost | undefined> {
  if (!uuid.test(id)) return undefined
  const res = await fetch(endpoint + '/' + id + '?' + new URLSearchParams({ category }), { cache: 'no-store' })
  if (res.status === 404) return undefined
  if (!res.ok) throw new Error(t('暂时无法读取公开文章。', 'Could not read this entry.'))
  const { post } = await res.json() as { post: PublicPost }
  return post.category === category ? post : undefined
}

function readEditKey(id: string) {
  try { return localStorage.getItem(keyPrefix + id) } catch { return null }
}
export function hasPostEditKey(id: string) { return Boolean(readEditKey(id)) }

async function send(path: string, method: string, body: object) {
  const res = await fetch(endpoint + path, {
    method, credentials: 'same-origin', cache: 'no-store', redirect: 'error',
    headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  })
  if (!res.ok) {
    const message: Record<number, string> = {
      400: t('请检查标题、正文和图片格式。', 'Check the title, text and image formats.'),
      403: path.endsWith('/pin')
        ? t('请在写作台确认站主配对状态。', 'Check owner pairing at the desk.')
        : path.endsWith('/delete')
        ? t('仅站主已配对的设备可以删除，请检查写作台的配对状态。', 'Only a paired owner device can delete. Check pairing at the desk.')
        : t('请使用发表时的浏览器或站主已配对的设备操作。', 'Use the original browser or a paired device.'),
      404: t('公开文章已移除。', 'This entry has been withdrawn.'),
      409: t('公开版本已发生变化。请刷新后查看最新版本，再决定如何更新。', 'Another version was published. Review it before updating.'),
      413: t('图文超过单篇 8 MiB 的上限，请缩小图片后重试。', 'The entry exceeds 8 MiB. Try smaller images.'),
      429: t('发表过于频繁，请稍后再试。', 'Too many requests. Try again later.'),
      507: t('服务器的公开文章空间已满。', 'The server has no space left for public entries.'),
    }
    throw new Error(message[res.status] || t('暂时无法连接公开文章服务，请稍后重试。', 'Publishing is unavailable. Try again later.'))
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
      if (typeof src !== 'string' || !/^data:image\/(jpeg|png|webp|gif);base64,/i.test(src)) throw new Error(t('这篇草稿有未保存在本机的图片，请重新插入图片后发表。', 'Reinsert any missing images before publishing.'))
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

export async function setEntryPin(slug: string, pinned: boolean, baseRev?: number) {
  const res = await send('/' + encodeURIComponent(slug) + '/pin', 'POST', { pinned, baseRev })
  const { pinnedAt } = await res.json() as { pinnedAt: string | null }
  if (pinned ? typeof pinnedAt !== 'string' || !Number.isFinite(Date.parse(pinnedAt)) : pinnedAt !== null) {
    throw new Error(t('请刷新后检查置顶状态。', 'Refresh to check the pin.'))
  }
  return pinnedAt
}
