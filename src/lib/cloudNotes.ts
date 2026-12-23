import type { JSONContent } from '@tiptap/core'
import { reflectionCategory, type NoteCategoryId } from '../content/site'
import { contentWithLocalImages, notesDb, referencedAssetIds, type LocalAsset, type LocalNote } from './localNotes'
import { supabase } from './supabase'

type CloudNoteRow = {
  id: string
  author_id: string
  category: NoteCategoryId
  slug: string
  title: string
  content: JSONContent
  plain_text: string
  status: 'draft' | 'published'
  created_at: string
  updated_at: string
}

export type CloudNote = {
  id: string
  authorId: string
  category: NoteCategoryId
  slug: string
  title: string
  content: JSONContent
  plainText: string
  status: 'draft' | 'published'
  createdAt: string
  updatedAt: string
}

function toCloudNote(row: CloudNoteRow): CloudNote {
  return {
    id: row.id,
    authorId: row.author_id,
    category: row.category,
    slug: row.slug,
    title: row.title,
    content: row.content,
    plainText: row.plain_text,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export async function getAuthorSession() {
  if (!supabase) return null
  const { data, error } = await supabase.auth.getSession()
  if (error) throw error
  return data.session
}

const columns = 'id, author_id, category, slug, title, content, plain_text, status, created_at, updated_at'

export type CloudLibraryScope = 'journal' | 'all'

export async function fetchCloudNotes(scope: CloudLibraryScope) {
  if (!supabase) return []
  const pageSize = 100
  const rows: CloudNoteRow[] = []
  for (let from = 0; ; from += pageSize) {
    let query = supabase.from('notes').select(columns).eq('status', 'published')
    if (scope === 'journal') query = query.neq('category', reflectionCategory.id)
    const { data, error } = await query.order('updated_at', { ascending: false }).order('id')
      .range(from, from + pageSize - 1)
    if (error) throw error
    rows.push(...data as CloudNoteRow[])
    if (data.length < pageSize) return rows.map(toCloudNote)
  }
}

export async function fetchCloudNote(category: string, slug: string) {
  if (!supabase) return undefined
  const { data, error } = await supabase
    .from('notes')
    .select(columns)
    .eq('status', 'published')
    .eq('category', category)
    .eq('slug', slug)
    .maybeSingle()
  if (error) throw error
  return data ? toCloudNote(data as CloudNoteRow) : undefined
}

type NoteSyncResult = 'unconfigured' | 'signed-out' | 'synced'
const noteSyncQueues = new Map<string, Promise<unknown>>()

function changeNote<T>(id: string, operation: () => Promise<T>) {
  // Publishing and deleting a note must finish in the order the author chose.
  const previous = noteSyncQueues.get(id) ?? Promise.resolve()
  const next = previous.catch(() => undefined).then(operation)
  noteSyncQueues.set(id, next)
  const clear = () => { if (noteSyncQueues.get(id) === next) noteSyncQueues.delete(id) }
  void next.then(clear, clear)
  return next
}

export function publishLocalNote(note: LocalNote) {
  return changeNote(note.id, () => uploadLocalNote(note))
}

async function uploadLocalNote(note: LocalNote): Promise<NoteSyncResult> {
  if (!supabase) return 'unconfigured' as const
  const session = await getAuthorSession()
  if (!session) return 'signed-out' as const

  const published = {
    id: note.id,
    category: note.category,
    slug: note.slug,
    title: note.title,
    content: note.content,
    plain_text: note.plainText,
    status: 'published',
    created_at: note.createdAt,
    updated_at: note.updatedAt,
  }

  const referenced = [...referencedAssetIds(note.content)]
  const assets = (await notesDb.assets.bulkGet(referenced)).filter((asset): asset is LocalAsset => asset?.noteId === note.id)
  const missing = referenced.filter(id => !assets.some(asset => asset.id === id))
  if (missing.length) {
    // Editing a published article on a second device legitimately has cloud-only images.
    const { data, error } = await supabase.from('note_assets').select('id').eq('note_id', note.id).in('id', missing)
    if (error) throw error
    const known = new Set(data.map(asset => asset.id as string))
    if (missing.some(id => !known.has(id))) throw new Error('这篇记录引用的图片不完整，请恢复图片后再发布。')
  }
  if (assets.length) {
    // Media metadata needs a parent row. A new note stays private while files upload.
    const { error } = await supabase.from('notes').upsert(
      { ...published, status: 'draft', title: '', content: { type: 'doc', content: [] }, plain_text: '' },
      { onConflict: 'id', ignoreDuplicates: true },
    )
    if (error) throw error
  }
  for (const asset of assets) {
    const path = `${session.user.id}/${note.id}/${asset.id}`
    const { error: uploadError } = await supabase.storage.from('note-assets').upload(path, asset.blob, { contentType: asset.mimeType, upsert: true })
    if (uploadError) throw uploadError

    const { error: assetError } = await supabase.from('note_assets').upsert({
      id: asset.id,
      note_id: note.id,
      storage_path: path,
      mime_type: asset.mimeType,
      created_at: asset.createdAt,
    })
    if (assetError) throw assetError
  }

  const { error: noteError } = await supabase.from('notes').upsert(published)
  if (noteError) throw noteError
  window.dispatchEvent(new Event('notes-cloud-sync'))
  return 'synced' as const
}

export function deleteCloudNote(noteId: string) {
  return changeNote(noteId, () => removeNote(noteId))
}

async function removeNote(noteId: string) {
  if (!supabase) return 'unconfigured' as const
  const session = await getAuthorSession()
  if (!session) return 'signed-out' as const

  const { data: note, error } = await supabase.from('notes').select('author_id').eq('id', noteId).maybeSingle()
  if (error) throw error
  if (note && note.author_id !== session.user.id) throw new Error('需要使用这篇记录的作者账号。')
  if (note) {
    const { error: deleteError } = await supabase.from('notes').delete().eq('id', noteId)
      .eq('author_id', session.user.id).select('id').single()
    if (deleteError) throw deleteError
  }
  // Once the record is gone, uncached readers never see a partially deleted article.
  // The deterministic folder also covers files left by a failed metadata write.
  const folder = `${session.user.id}/${noteId}`
  const bucket = supabase.storage.from('note-assets')
  const batch = 100
  for (;;) {
    const { data: files, error: listError } = await bucket.list(folder, { limit: batch })
    if (listError) throw listError
    if (files.length) {
      const paths = files.map(file => `${folder}/${file.name}`)
      const { data: removed, error: storageError } = await bucket.remove(paths)
      if (storageError) throw storageError
      if (removed.length !== paths.length) throw new Error('图片未全部移除，请重试。')
    }
    if (files.length < batch) break
  }

  window.dispatchEvent(new Event('notes-cloud-sync'))
  return 'deleted' as const
}

export async function contentWithCloudImages(content: JSONContent, noteId: string) {
  const copy = structuredClone(content)
  const client = supabase
  if (!client) return copy
  const { data, error } = await client.from('note_assets').select('id, storage_path').eq('note_id', noteId)
  if (error) throw error
  const paths = new Map((data ?? []).map((asset) => [asset.id as string, asset.storage_path as string]))

  const walk = async (node: JSONContent): Promise<void> => {
    const assetId = node.attrs?.assetId as string | undefined
    const path = assetId ? paths.get(assetId) : undefined
    if (path && !String(node.attrs?.src).startsWith('blob:')) {
      const { data: signed, error: signedError } = await client.storage.from('note-assets').createSignedUrl(path, 3600)
      if (!signedError && signed?.signedUrl) {
        node.attrs ??= {}
        node.attrs.src = signed.signedUrl
      }
    }
    await Promise.all(node.content?.map(walk) ?? [])
  }

  await walk(copy)
  return copy
}

export async function resolveDraftImages(note: LocalNote, published?: Pick<LocalNote, 'content'>) {
  const local = await contentWithLocalImages(note.content)
  if (!published) return local
  const publicIds = referencedAssetIds(published.content)
  function hasMissingPublicImage(node: JSONContent): boolean {
    return (publicIds.has(node.attrs?.assetId) && String(node.attrs?.src).startsWith('asset://')) ||
      Boolean(node.content?.some(hasMissingPublicImage))
  }
  if (hasMissingPublicImage(local.content)) {
    try { local.content = await contentWithCloudImages(local.content, note.id) }
    catch { /* Local images and stored references remain available offline. */ }
  }
  return local
}
