import Dexie, { type EntityTable } from 'dexie'
import { useEffect } from 'react'
import { exportNotesBackup, notesDb } from './localNotes'
import { usePrivateDraftSync } from './privateDraftSync'

type Directory = FileSystemDirectoryHandle & {
  queryPermission(options: { mode: 'readwrite' }): Promise<PermissionState>
  requestPermission(options: { mode: 'readwrite' }): Promise<PermissionState>
}

type Folder = {
  id: 'folder'
  directory: Directory
  nextSlot: number
  lastSaved: number
  revision?: string
  error?: string
}

const database = new Dexie('znzskylark-backup-folder') as Dexie & { folders: EntityTable<Folder, 'id'> }
database.version(1).stores({ folders: 'id' })
const lockName = 'znzskylark-folder-backup'
const options = { mode: 'readwrite' } as const
const pickerWindow = window as Window & {
  showDirectoryPicker?: (options: { id: string; mode: 'readwrite' }) => Promise<Directory>
}

export const supportsFolderBackup = typeof pickerWindow.showDirectoryPicker === 'function' && Boolean(navigator.locks)
export const getBackupFolder = () => database.folders.get('folder')

export function useDraftFolderBackupAfterSync() {
  const sync = usePrivateDraftSync()
  useEffect(() => {
    if (sync.paired && sync.status === 'synced') void writeFolderBackup().catch(() => {})
  }, [sync.status, sync.lastSyncedAt, sync.paired])
}

export async function chooseBackupFolder() {
  const chosen = await pickerWindow.showDirectoryPicker!({ id: 'znzskylark-drafts', ...options })
  await navigator.locks.request(lockName, async () => {
    // Only our three slots inside a brand-new directory are ever overwritten.
    const name = 'ZNZSKYLARK-草稿-' + crypto.randomUUID()
    try {
      await chosen.getDirectoryHandle(name)
      throw new Error('备份目录已存在，请重新选择。')
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'NotFoundError')) throw error
    }
    const directory = await chosen.getDirectoryHandle(name, { create: true }) as Directory
    await database.folders.put({ id: 'folder', directory, nextSlot: 1, lastSaved: 0 })
  })
  await writeFolderBackup(true)
}

export async function resumeBackupFolder(folder: Folder) {
  if (await folder.directory.requestPermission(options) !== 'granted') {
    throw new Error('请允许写入选定的文件夹，或改选其他文件夹。')
  }
  await writeFolderBackup(true)
}

export async function disconnectBackupFolder() {
  await navigator.locks.request(lockName, () => database.folders.delete('folder'))
}

// Sync revisions are small even when notes contain photos. Serialize the full
// backup only after a change and at most once per minute on the automatic path.
export async function writeFolderBackup(force = false) {
  if (!supportsFolderBackup || !await getBackupFolder()) return
  await navigator.locks.request(lockName, async () => {
    const folder = await getBackupFolder()
    if (!folder) return
    try {
      if (await folder.directory.queryPermission(options) !== 'granted') {
        throw new Error('文件夹写入权限已暂停。请点击「授权并备份」。')
      }
      if (!force && Date.now() - folder.lastSaved < 60_000) return
      const bases = await notesDb.privateDraftBases.toArray()
      const revision = JSON.stringify(bases.filter(base => base.stamp !== null).map(base => [base.id, base.rev]))
      if (!force && revision === folder.revision) return
      if (!folder.lastSaved && !await notesDb.notes.count()) {
        if (folder.error) await database.folders.update('folder', { error: undefined })
        return
      }
      const blob = await exportNotesBackup()
      const file = await folder.directory.getFileHandle('记录备份-' + folder.nextSlot + '.json', { create: true })
      const stream = await file.createWritable()
      try {
        await stream.write(blob)
        await stream.close()
      } catch (error) {
        await stream.abort().catch(() => {})
        throw error
      }
      await database.folders.update('folder', {
        nextSlot: folder.nextSlot % 3 + 1, lastSaved: Date.now(), revision, error: undefined,
      })
    } catch (error) {
      const message = error instanceof Error && !(error instanceof DOMException) ? error.message :
        '无法写入备份。请检查文件夹是否可用、磁盘空间和写入权限，再重试。'
      if (folder.error !== message) await database.folders.update('folder', { error: message })
    }
  })
}
