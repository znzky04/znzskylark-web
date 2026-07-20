import Dexie, { type EntityTable } from 'dexie'
import type { JSONContent } from '@tiptap/core'
import type { NoteCategoryId } from '../content/site'

export type LocalNote = {
  id: string
  category: NoteCategoryId
  slug: string
  title: string
  content: JSONContent
  plainText: string
  createdAt: string
  updatedAt: string
  isDraft: boolean
}

export type LocalAsset = {
  id: string
  noteId: string
  blob: Blob
  mimeType: string
  createdAt: string
}

type NotesBackup = {
  format: 'enze-garden-notes'
  version: 1
  exportedAt: string
  notes: LocalNote[]
  assets: Array<Omit<LocalAsset, 'blob'> & { dataUrl: string }>
}

class PersonalNotesDatabase extends Dexie {
  notes!: EntityTable<LocalNote, 'id'>
  assets!: EntityTable<LocalAsset, 'id'>

  constructor() {
    super('enze-garden-notes')
    this.version(1).stores({
      notes: 'id, category, slug, updatedAt, createdAt, isDraft, [category+slug]',
      assets: 'id, noteId, createdAt',
    })
  }
}

export const notesDb = new PersonalNotesDatabase()

export function makeNoteSlug() {
  return crypto.randomUUID()
}

export function textFromContent(content: JSONContent) {
  const parts: string[] = []

  const walk = (node?: JSONContent) => {
    if (!node) return
    if (node.text) parts.push(node.text)
    node.content?.forEach(walk)
  }

  walk(content)
  return parts.join(' ').replace(/\s+/g, ' ').trim()
}

export function contentForStorage(content: JSONContent): JSONContent {
  const copy = structuredClone(content)

  const walk = (node: JSONContent) => {
    if (node.attrs?.assetId) {
      node.attrs.src = `asset://${String(node.attrs.assetId)}`
    }
    node.content?.forEach(walk)
  }

  walk(copy)
  return copy
}

export async function contentWithLocalImages(content: JSONContent) {
  const copy = structuredClone(content)
  const urls: string[] = []

  const walk = async (node: JSONContent): Promise<void> => {
    const assetId = node.attrs?.assetId as string | undefined
    if (assetId) {
      const asset = await notesDb.assets.get(assetId)
      if (asset) {
        const url = URL.createObjectURL(asset.blob)
        urls.push(url)
        node.attrs ??= {}
        node.attrs.src = url
      }
    }
    await Promise.all(node.content?.map(walk) ?? [])
  }

  await walk(copy)
  return { content: copy, urls }
}

export async function deleteLocalNote(note: LocalNote) {
  await notesDb.transaction('rw', notesDb.notes, notesDb.assets, async () => {
    await notesDb.notes.delete(note.id)
    await notesDb.assets.where('noteId').equals(note.id).delete()
  })
}

export async function optimizeImageForStorage(file: File) {
  if (file.type === 'image/gif') return file

  try {
    const image = await createImageBitmap(file)
    const longestEdge = Math.max(image.width, image.height)

    if (longestEdge <= 1920 && file.size <= 2 * 1024 * 1024) {
      image.close()
      return file
    }

    const scale = Math.min(1, 1920 / longestEdge)
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(image.width * scale))
    canvas.height = Math.max(1, Math.round(image.height * scale))
    canvas.getContext('2d')?.drawImage(image, 0, 0, canvas.width, canvas.height)
    image.close()

    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', 0.88))
    return blob ? new File([blob], `${file.name.replace(/\.[^.]+$/, '')}.webp`, { type: 'image/webp' }) : file
  } catch {
    return file
  }
}

function blobToDataUrl(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
}

async function dataUrlToBlob(dataUrl: string) {
  const response = await fetch(dataUrl)
  return response.blob()
}

export async function exportNotesBackup() {
  const [notes, assets] = await Promise.all([notesDb.notes.toArray(), notesDb.assets.toArray()])
  const backup: NotesBackup = {
    format: 'enze-garden-notes',
    version: 1,
    exportedAt: new Date().toISOString(),
    notes,
    assets: await Promise.all(assets.map(async ({ blob, ...asset }) => ({ ...asset, dataUrl: await blobToDataUrl(blob) }))),
  }

  return new Blob([JSON.stringify(backup)], { type: 'application/json' })
}

function isBackup(value: unknown): value is NotesBackup {
  if (!value || typeof value !== 'object') return false
  const backup = value as Partial<NotesBackup>
  return backup.format === 'enze-garden-notes' && backup.version === 1 && Array.isArray(backup.notes) && Array.isArray(backup.assets)
}

export async function importNotesBackup(file: File) {
  const parsed: unknown = JSON.parse(await file.text())
  if (!isBackup(parsed)) throw new Error('不是有效的 Enze Garden 备份文件。')

  const preparedAssets = await Promise.all(parsed.assets.map(async (asset) => {
    if (!asset.id || !asset.noteId || !asset.mimeType || !asset.dataUrl || !asset.createdAt) {
      throw new Error('备份中包含格式不完整的图片。')
    }
    return {
      id: asset.id,
      noteId: asset.noteId,
      mimeType: asset.mimeType,
      createdAt: asset.createdAt,
      blob: await dataUrlToBlob(asset.dataUrl),
    }
  }))

  let imported = 0
  let skipped = 0

  await notesDb.transaction('rw', notesDb.notes, notesDb.assets, async () => {
    for (const note of parsed.notes) {
      if (!note?.id || !note.slug || !note.title || !note.category || !note.updatedAt || !note.createdAt) {
        throw new Error('备份中包含格式不完整的文章。')
      }

      const current = await notesDb.notes.get(note.id)
      if (current && current.updatedAt >= note.updatedAt) {
        skipped += 1
        continue
      }

      await notesDb.notes.put(note)
      await notesDb.assets.where('noteId').equals(note.id).delete()

      const relatedAssets = preparedAssets.filter((asset) => asset.noteId === note.id)
      for (const asset of relatedAssets) {
        await notesDb.assets.put(asset)
      }
      imported += 1
    }
  })

  return { imported, skipped }
}
