import Dexie, { type EntityTable } from 'dexie'
import type { JSONContent } from '@tiptap/core'
import { allNoteCategories, type NoteCategoryId } from '../content/site'

export type NoteVersion = {
  id: string
  category: NoteCategoryId
  slug: string
  title: string
  content: JSONContent
  plainText: string
  createdAt: string
  updatedAt: string
}

export type LocalNote = NoteVersion & { isDraft: boolean; publication?: NoteVersion; publicPost?: { id: string; rev: number } }

export function noteVersion({ id, category, slug, title, content, plainText, createdAt, updatedAt }: NoteVersion): NoteVersion {
  return { id, category, slug, title, content, plainText, createdAt, updatedAt }
}

export type LocalAsset = {
  id: string
  noteId: string
  blob: Blob
  mimeType: string
  createdAt: string
}

type BackupAsset = Omit<LocalAsset, 'blob'> & { dataUrl: string }
export type PrivateDraftPayload = { note: LocalNote; assets: BackupAsset[] }
export type DraftSyncBase = { id: string; rev: number; stamp: string | null }

type NotesBackup = {
  format: 'enze-garden-notes'
  version: 1
  exportedAt: string
  notes: LocalNote[]
  assets: BackupAsset[]
}

class PersonalNotesDatabase extends Dexie {
  notes!: EntityTable<LocalNote, 'id'>
  assets!: EntityTable<LocalAsset, 'id'>
  privateDraftBases!: EntityTable<DraftSyncBase, 'id'>

  constructor() {
    super('enze-garden-notes')
    this.version(1).stores({
      notes: 'id, category, slug, updatedAt, createdAt, isDraft, [category+slug]',
      assets: 'id, noteId, createdAt',
    })
    this.version(2).stores({ privateDraftBases: 'id' })
  }
}

export const notesDb = new PersonalNotesDatabase()

// The server and IndexedDB can serialize the same object with different key order.
export function canonicalDraft(value: unknown): string {
  return JSON.stringify(value, (_key, item) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return item
    return Object.fromEntries(Object.keys(item).sort().map(key => [key, item[key]]))
  })
}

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

export function referencedAssetIds(content: JSONContent) {
  const ids = new Set<string>()
  function visit(node: JSONContent) {
    if (node.type === 'image' && typeof node.attrs?.assetId === 'string') ids.add(node.attrs.assetId)
    node.content?.forEach(visit)
  }
  visit(content)
  return ids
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

export async function deleteLocalNote(note: Pick<LocalNote, 'id'>) {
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
  const [notes, assets] = await notesDb.transaction('r', notesDb.notes, notesDb.assets,
    () => Promise.all([notesDb.notes.toArray(), notesDb.assets.toArray()]))
  const backup: NotesBackup = {
    format: 'enze-garden-notes',
    version: 1,
    exportedAt: new Date().toISOString(),
    notes,
    assets: await Promise.all(assets.map(async ({ blob, ...asset }) => ({ ...asset, dataUrl: await blobToDataUrl(blob) }))),
  }

  return new Blob([JSON.stringify(backup)], { type: 'application/json' })
}

export async function encodeDraftAssets(assets: LocalAsset[]): Promise<BackupAsset[]> {
  return Promise.all(assets.map(async ({ blob, ...asset }) => ({ ...asset, dataUrl: await blobToDataUrl(blob) })))
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isContentNode(value: unknown): boolean {
  return isRecord(value) && typeof value.type === 'string' &&
    (value.text === undefined || typeof value.text === 'string') &&
    (value.attrs === undefined || isRecord(value.attrs)) &&
    (value.marks === undefined || (Array.isArray(value.marks) && value.marks.every(mark =>
      isRecord(mark) && typeof mark.type === 'string' && (mark.attrs === undefined || isRecord(mark.attrs))))) &&
    (value.content === undefined || (Array.isArray(value.content) && value.content.every(isContentNode)))
}

function isVersion(note: unknown): note is NoteVersion & Record<string, unknown> {
  return isRecord(note) && typeof note.id === 'string' && !!note.id &&
    typeof note.slug === 'string' && !!note.slug && typeof note.title === 'string' && !!note.title &&
    allNoteCategories.some(category => category.id === note.category) && typeof note.plainText === 'string' &&
    typeof note.createdAt === 'string' && Number.isFinite(Date.parse(note.createdAt)) &&
    typeof note.updatedAt === 'string' && Number.isFinite(Date.parse(note.updatedAt)) &&
    isRecord(note.content) && note.content.type === 'doc' && isContentNode(note.content)
}

function isBackup(value: unknown): value is NotesBackup {
  return isRecord(value) && value.format === 'enze-garden-notes' && value.version === 1 &&
    Array.isArray(value.notes) && value.notes.every(note => isRecord(note) && isVersion(note) &&
      typeof note.isDraft === 'boolean' && (note.publication === undefined ||
        (isVersion(note.publication) && note.publication.id === note.id))) && Array.isArray(value.assets)
}

async function prepareBackupAssets(parsed: NotesBackup) {
  const noteIds = new Set(parsed.notes.map(note => note.id))
  if (noteIds.size !== parsed.notes.length) throw new Error('备份中有重复的文章编号。')
  if (parsed.assets.some(asset => !asset || typeof asset.noteId !== 'string' || !asset.noteId)) {
    throw new Error('备份中的图片缺少所属文章编号。')
  }
  const assetIds = new Set<string>()
  // Older exports can contain unused image blobs from abandoned unsaved notes.
  return Promise.all(parsed.assets.filter(asset => noteIds.has(asset.noteId)).map(async (asset) => {
    if (typeof asset.id !== 'string' || !asset.id ||
      typeof asset.dataUrl !== 'string' || typeof asset.mimeType !== 'string' ||
      !asset.mimeType.startsWith('image/') || !asset.dataUrl.toLowerCase().startsWith('data:' + asset.mimeType.toLowerCase() + ';base64,') ||
      typeof asset.createdAt !== 'string' || !Number.isFinite(Date.parse(asset.createdAt)) || assetIds.has(asset.id)) {
      throw new Error('备份中包含格式不完整的图片。')
    }
    assetIds.add(asset.id)
    return {
      id: asset.id,
      noteId: asset.noteId,
      mimeType: asset.mimeType,
      createdAt: asset.createdAt,
      blob: await dataUrlToBlob(asset.dataUrl),
    }
  }))
}

export async function decodePrivateDraft(payload: PrivateDraftPayload, id: string) {
  const backup = { format: 'enze-garden-notes', version: 1, notes: [payload.note], assets: payload.assets }
  if (!isBackup(backup) || payload.note.id !== id || payload.assets.some(asset => asset?.noteId !== id)) {
    throw new Error('服务器草稿格式不完整。')
  }
  const assets = await prepareBackupAssets(backup)
  validateDraftImages(payload.note, assets)
  return { note: payload.note, assets }
}

export function validateDraftImages(note: LocalNote, assets: LocalAsset[]) {
  if (!note.isDraft) return
  const available = note.publication ? referencedAssetIds(note.publication.content) : new Set<string>()
  for (const asset of assets) available.add(asset.id)
  for (const id of referencedAssetIds(note.content)) {
    if (!available.has(id)) throw new Error('草稿缺少引用的图片，已保留原有内容。')
  }
}

// Called inside the transaction that decides whether a local version diverged.
export async function forkDraft(note: LocalNote) {
  const id = makeNoteSlug()
  const content = structuredClone(note.content)
  const replacements = new Map<string, string>()
  for (const assetId of referencedAssetIds(content)) {
    const asset = await notesDb.assets.get(assetId)
    if (!asset || asset.noteId !== note.id) throw new Error('保留冲突副本时缺少原图。')
    const newAssetId = makeNoteSlug()
    replacements.set(assetId, newAssetId)
    await notesDb.assets.add({ ...asset, id: newAssetId, noteId: id })
  }
  function remap(node: JSONContent) {
    const replacement = replacements.get(node.attrs?.assetId)
    if (replacement && node.attrs) {
      node.attrs.assetId = replacement
      node.attrs.src = 'asset://' + replacement
    }
    node.content?.forEach(remap)
  }
  remap(content)
  const copy: LocalNote = { ...noteVersion(note), id, slug: id, title: note.title + '（冲突副本）', content, isDraft: true }
  await notesDb.notes.add(copy)
  return { copy, replacements }
}

export async function importNotesBackup(file: File) {
  const parsed: unknown = JSON.parse(await file.text())
  if (!isBackup(parsed)) throw new Error('不是有效的 Enze Garden 备份文件。')
  const preparedAssets = await prepareBackupAssets(parsed)

  let imported = 0
  let skipped = 0

  await notesDb.transaction('rw', notesDb.notes, notesDb.assets, async () => {
    for (const note of parsed.notes) {
      const current = await notesDb.notes.get(note.id)
      if (current && Date.parse(current.updatedAt) >= Date.parse(note.updatedAt)) {
        skipped += 1
        continue
      }

      const relatedAssets = preparedAssets.filter((asset) => asset.noteId === note.id)
      validateDraftImages(note, relatedAssets)
      await notesDb.notes.put(note)
      await notesDb.assets.where('noteId').equals(note.id).delete()
      for (const asset of relatedAssets) {
        const existing = await notesDb.assets.get(asset.id)
        if (existing && existing.noteId !== note.id) throw new Error('图片编号与已有文章冲突，已取消导入。')
        await notesDb.assets.put(asset)
      }
      imported += 1
    }
  })

  return { imported, skipped }
}
