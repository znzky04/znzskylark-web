import Dexie, { type ObservabilitySet } from 'dexie'
import { useSyncExternalStore } from 'react'
import {
  canonicalDraft, decodePrivateDraft, encodeDraftAssets, forkDraft, notesDb,
  referencedAssetIds, validateDraftImages, type DraftSyncBase, type LocalNote, type PrivateDraftPayload,
} from './localNotes'

type SyncState = {
  paired: boolean
  status: 'checking' | 'unpaired' | 'syncing' | 'synced' | 'offline' | 'error'
  lastSyncedAt: number | null
  error: string | null
}
type RemoteHead = { id: string; rev: number; deleted: boolean }
type RemoteDraft = { id: string; rev: number; payload: PrivateDraftPayload | null }
const prefix = '/api/private-notes'
const listeners = new Set<() => void>()
let state: SyncState = { paired: false, status: 'checking', lastSyncedAt: null, error: null }
let running: Promise<void> | undefined
let rerun = false

function update(changes: Partial<SyncState>) {
  state = { ...state, ...changes }
  for (const listener of listeners) listener()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

export function usePrivateDraftSync() {
  return useSyncExternalStore(subscribe, () => state)
}

export function getPrivateDraftSyncState() {
  return state
}

class SyncHttpError extends Error {
  status: number
  constructor(status: number) {
    const message = status === 413 ? '这篇草稿或图片超过服务器单篇容量。' :
      status === 507 ? '服务器草稿空间已满。' : '暂时无法与草稿服务器同步。'
    super(message)
    this.status = status
  }
}

async function api<T>(path: string, body?: unknown): Promise<T> {
  const result = await fetch(prefix + path, {
    credentials: 'same-origin', cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(90000),
    ...(body !== undefined ? { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}),
  })
  if (!result.ok) throw new SyncHttpError(result.status)
  return result.json()
}

async function fingerprint(note?: LocalNote) {
  if (!note) return null
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(canonicalDraft(note)))
  return Array.from(new Uint8Array(bytes), value => value.toString(16).padStart(2, '0')).join('')
}

async function readLocal(id: string) {
  return notesDb.transaction('r', notesDb.notes, notesDb.privateDraftBases, async () => ({
    note: await notesDb.notes.get(id),
    base: await notesDb.privateDraftBases.get(id),
  }))
}

async function upload(id: string, note: LocalNote | undefined, base: DraftSyncBase | undefined, baseRev: number, stamp: string | null) {
  let payload: PrivateDraftPayload | null = null
  if (note) {
    const referenced = referencedAssetIds(note.content)
    if (note.publication) for (const assetId of referencedAssetIds(note.publication.content)) referenced.add(assetId)
    const assets = (await notesDb.assets.where('noteId').equals(id).toArray()).filter(asset => referenced.has(asset.id))
    validateDraftImages(note, assets)
    payload = { note, assets: await encodeDraftAssets(assets) }
  }
  const { rev } = await api<{ rev: number }>('/notes/' + encodeURIComponent(id), { baseRev, payload })
  // Only the uploaded content was acknowledged. An edit made during upload stays dirty.
  await notesDb.transaction('rw', notesDb.privateDraftBases, async () => {
    const latest = await notesDb.privateDraftBases.get(id)
    if (latest?.rev === base?.rev) await notesDb.privateDraftBases.put({ id, rev, stamp })
  })
}

async function pull(id: string, local: LocalNote | undefined, base: DraftSyncBase | undefined, localStamp: string | null) {
  const remote = await api<RemoteDraft>('/notes/' + encodeURIComponent(id))
  if (remote.id !== id || !Number.isSafeInteger(remote.rev) || remote.rev < 1) throw new Error('服务器返回的草稿版本无效。')
  const incoming = remote.payload === null ? null : await decodePrivateDraft(remote.payload, id)
  const remoteStamp = await fingerprint(incoming?.note)
  return notesDb.transaction('rw', notesDb.notes, notesDb.assets, notesDb.privateDraftBases, async () => {
    const current = await notesDb.notes.get(id)
    const latest = await notesDb.privateDraftBases.get(id)
    if (canonicalDraft(current ?? null) !== canonicalDraft(local ?? null) || latest?.rev !== base?.rev) {
      return true // The local edit or another tab's import won this iteration.
    }
    const fork = Boolean(current && localStamp !== (base?.stamp ?? null) && localStamp !== remoteStamp)
    if (fork && current) await forkDraft(current)
    if (incoming) {
      for (const asset of incoming.assets) {
        const existing = await notesDb.assets.get(asset.id)
        if (existing && existing.noteId !== id) throw new Error('图片编号与已有草稿冲突。')
        await notesDb.assets.put(asset)
      }
      await notesDb.notes.put(incoming.note)
    } else if (current) {
      await notesDb.notes.delete(id)
    }
    // Keep earlier blobs available to an editor still open on the previous text.
    // Only the current draft's referenced images are sent to the server.
    await notesDb.privateDraftBases.put({ id, rev: remote.rev, stamp: remoteStamp })
    return fork
  })
}

async function syncNote(id: string, remote?: RemoteHead) {
  const { note, base } = await readLocal(id)
  const stamp = await fingerprint(note)
  const baseRev = base?.rev ?? 0
  if (remote && remote.rev !== baseRev) return pull(id, note, base, stamp)
  if (!remote && !note) return false
  if (remote && stamp === base?.stamp) return false
  try {
    await upload(id, note, base, remote?.rev ?? 0, stamp)
  } catch (error) {
    if (error instanceof SyncHttpError && error.status === 409) return true
    throw error
  }
  return false
}

async function syncAll() {
  const { paired } = await api<{ paired: boolean }>('/session')
  if (!paired) {
    update({ status: 'unpaired', paired: false, error: null, lastSyncedAt: null })
    return
  }
  update({ status: 'syncing', paired: true, error: null })
  let needsRetry = false
  // Fetch only revisions in idle polls. Note bodies and images travel on a change.
  for (let iteration = 0; iteration < 3; iteration++) {
    const [{ notes: heads }, ids, baseIds] = await Promise.all([
      api<{ notes: RemoteHead[] }>('/notes'),
      notesDb.notes.toCollection().primaryKeys(), notesDb.privateDraftBases.toCollection().primaryKeys(),
    ])
    const remote = new Map(heads.map(head => [head.id, head]))
    needsRetry = false
    let problem: unknown
    for (const id of new Set([...remote.keys(), ...ids, ...baseIds])) {
      try {
        if (await syncNote(id, remote.get(id))) needsRetry = true
      } catch (error) {
        if (error instanceof SyncHttpError && error.status === 401) throw error
        problem ??= error
      }
    }
    if (problem) throw problem
    if (!needsRetry) break
  }
  if (needsRetry) throw new Error('其他设备也在保存，稍后会自动重试。')
  update({ status: 'synced', lastSyncedAt: Date.now(), error: null })
}

export function syncPrivateDrafts(): Promise<void> {
  if (running) { rerun = true; return running }
  running = (async () => {
    do {
      rerun = false
      try {
        if (!navigator.onLine) { update({ status: 'offline', error: null }); return }
        if (navigator.locks) await navigator.locks.request('enze-private-draft-sync', syncAll)
        else await syncAll()
      } catch (error) {
        if (error instanceof SyncHttpError && error.status === 401) {
          update({ status: 'unpaired', paired: false, error: null, lastSyncedAt: null })
        } else {
          update({ status: navigator.onLine ? 'error' : 'offline', error: error instanceof Error ? error.message : '同步暂未完成。' })
        }
      }
    } while (rerun)
  })().finally(() => { running = undefined })
  return running
}

export function startPrivateDraftSync() {
  let debounce: number | undefined
  const sync = () => { void syncPrivateDrafts() }
  const onVisibility = () => { if (document.visibilityState === 'visible') sync() }
  const onMutation = (parts: ObservabilitySet) => {
    if (!state.paired || !Object.keys(parts).some(path => path.startsWith('idb://enze-garden-notes/notes/'))) return
    window.clearTimeout(debounce)
    debounce = window.setTimeout(sync, 800)
  }
  Dexie.on('storagemutated', onMutation)
  window.addEventListener('online', sync)
  window.addEventListener('offline', sync)
  window.addEventListener('focus', onVisibility)
  document.addEventListener('visibilitychange', onVisibility)
  const interval = window.setInterval(() => {
    if (document.visibilityState === 'visible' && (state.paired || state.status === 'error' || state.status === 'offline')) sync()
  }, 30000)
  sync()
  return () => {
    window.clearTimeout(debounce)
    window.clearInterval(interval)
    Dexie.on.storagemutated.unsubscribe(onMutation)
    window.removeEventListener('online', sync)
    window.removeEventListener('offline', sync)
    window.removeEventListener('focus', onVisibility)
    document.removeEventListener('visibilitychange', onVisibility)
  }
}
