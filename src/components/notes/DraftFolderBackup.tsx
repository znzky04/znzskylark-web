import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import {
  chooseBackupFolder, disconnectBackupFolder, getBackupFolder, resumeBackupFolder,
  supportsFolderBackup,
} from '../../lib/draftFolderBackup'

export function DraftFolderBackup() {
  const folder = useLiveQuery(() => supportsFolderBackup ? getBackupFolder() : undefined, [])
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  if (!supportsFolderBackup) return null

  async function run(action: () => Promise<void>) {
    setBusy(true)
    setMessage('')
    try { await action() }
    catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) {
        setMessage('操作未完成，请检查文件夹和浏览器的写入权限，再重试。')
      }
    } finally { setBusy(false) }
  }

  return <div className="author-folder-backup">
    <p>自动备份到文件夹</p>
    {folder ? <>
      <p>位置：{folder.directory.name}。保留最近三份 JSON，导入即可恢复。</p>
      <p className="author-tool-status" role="status">{folder.error || (folder.lastSaved ?
        '最近写入：' + new Date(folder.lastSaved).toLocaleString() : '已连接，等待第一篇草稿。')}</p>
      <div className="author-tool-actions">
        <button type="button" className="notes-backup-button" disabled={busy} onClick={() => void run(() => resumeBackupFolder(folder))}>{folder.error ? '授权并备份' : '立即备份'}</button>
        <button type="button" className="notes-backup-button" disabled={busy} onClick={() => void run(disconnectBackupFolder)}>停止自动备份</button>
      </div>
    </> : <>
      <p>在这台电脑选择位置，网站打开并同步后会把变化的记录和图片备份到专用子文件夹。</p>
      <button type="button" className="notes-backup-button" disabled={busy} onClick={() => void run(chooseBackupFolder)}>选择备份文件夹</button>
    </>}
    {message && <p className="author-tool-status" role="status">{message}</p>}
  </div>
}
