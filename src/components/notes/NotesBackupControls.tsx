import { useRef, useState } from 'react'
import { Download, Upload } from 'lucide-react'
import { exportNotesBackup, importNotesBackup } from '../../lib/localNotes'
import { DraftFolderBackup } from './DraftFolderBackup'
import { getPrivateDraftSyncState, syncPrivateDrafts } from '../../lib/privateDraftSync'

export function NotesBackupControls() {
  const inputRef = useRef<HTMLInputElement>(null)
  const [status, setStatus] = useState('')

  async function exportBackup() {
    setStatus('正在准备本机备份…')
    try {
      if (navigator.onLine) await syncPrivateDrafts()
      const sync = getPrivateDraftSyncState()
      const blob = await exportNotesBackup()
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `enze-garden-notes-${new Date().toISOString().slice(0, 10)}.json`
      link.click()
      URL.revokeObjectURL(url)
      setStatus(sync.status === 'synced' ? '已下载同步后的草稿和图片。' : '已下载此浏览器现有的草稿和图片。')
    } catch {
      setStatus('备份生成失败，请重试。')
    }
  }

  async function importBackup(file?: File) {
    if (!file) return
    setStatus('正在导入备份…')
    try {
      const result = await importNotesBackup(file)
      setStatus(`已导入 ${result.imported} 篇；保留本地较新版本 ${result.skipped} 篇。`)
    } catch (error) {
      setStatus(error instanceof Error ? error.message : '导入失败，请检查备份文件。')
    } finally {
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  return (
    <div className="author-backup-controls">
      <p>导出本地文章和图片，可在另一台设备恢复。</p>
      <div className="author-tool-actions">
        <button type="button" className="notes-backup-button" onClick={() => void exportBackup()}><Download size={15} />导出</button>
        <button type="button" className="notes-backup-button" onClick={() => inputRef.current?.click()}><Upload size={15} />导入</button>
        <input ref={inputRef} className="hidden" type="file" accept="application/json,.json" onChange={(event) => void importBackup(event.target.files?.[0])} />
      </div>
      {status ? <p className="author-tool-status" role="status">{status}</p> : null}
      <DraftFolderBackup />
    </div>
  )
}
