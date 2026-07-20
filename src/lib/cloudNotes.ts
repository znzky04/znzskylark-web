import type { JSONContent } from '@tiptap/core'
import type { NoteCategoryId } from '../content/site'
import { notesDb, type LocalNote } from './localNotes'
import { supabase } from './supabase'

type CloudNoteRow = {
  id: string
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
  const { data } = await supabase.auth.getSession()
  return data.session
}

export async function fetchCloudNotes() {
  if (!supabase) return []
  const { data, error } = await supabase
    .from('notes')
    .select('id, category, slug, title, content, plain_text, status, created_at, updated_at')
    .order('updated_at', { ascending: false })
  if (error) throw error
  return (data as CloudNoteRow[]).map(toCloudNote)
}

export async function fetchCloudNote(category: string, slug: string) {
  if (!supabase) return undefined
  const { data, error } = await supabase
    .from('notes')
    .select('id, category, slug, title, content, plain_text, status, created_at, updated_at')
    .eq('category', category)
    .eq('slug', slug)
    .maybeSingle()
  if (error) throw error
  return data ? toCloudNote(data as CloudNoteRow) : undefined
}

export async function syncLocalNoteToCloud(note: LocalNote) {
  if (!supabase) return 'unconfigured' as const
  const session = await getAuthorSession()
  if (!session) return 'signed-out' as const

  const { error: noteError } = await supabase.from('notes').upsert({
    id: note.id,
    category: note.category,
    slug: note.slug,
    title: note.title,
    content: note.content,
    plain_text: note.plainText,
    status: 'published',
    created_at: note.createdAt,
    updated_at: note.updatedAt,
  })
  if (noteError) throw noteError

  const assets = await notesDb.assets.where('noteId').equals(note.id).toArray()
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

  window.dispatchEvent(new Event('notes-cloud-sync'))
  return 'synced' as const
}

export async function syncAllLocalNotes() {
  const notes = await notesDb.notes.toArray()
  for (const note of notes) {
    const publishedNote = note.isDraft ? { ...note, isDraft: false, updatedAt: new Date().toISOString() } : note
    if (note.isDraft) await notesDb.notes.put(publishedNote)
    await syncLocalNoteToCloud(publishedNote)
  }
  return notes.length
}

export async function deleteCloudNote(noteId: string) {
  if (!supabase) return 'unconfigured' as const
  const session = await getAuthorSession()
  if (!session) return 'signed-out' as const

  const { data: assets, error: assetsError } = await supabase
    .from('note_assets')
    .select('storage_path')
    .eq('note_id', noteId)
  if (assetsError) throw assetsError

  const paths = (assets ?? []).map((asset) => asset.storage_path as string)
  if (paths.length) {
    const { error: storageError } = await supabase.storage.from('note-assets').remove(paths)
    if (storageError) throw storageError
  }

  const { error: noteError } = await supabase.from('notes').delete().eq('id', noteId)
  if (noteError) throw noteError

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
    if (path) {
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
