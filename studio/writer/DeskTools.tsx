import { useEffect, useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Download, Upload, RefreshCw, FolderOpen, ChevronDown } from 'lucide-react'
import { t } from './i18n'
import { exportNotesBackup, importNotesBackup } from './lib/localNotes'
import { getPrivateDraftSyncState, syncPrivateDrafts, usePrivateDraftSync } from './lib/privateDraftSync'
import {
  chooseBackupFolder, disconnectBackupFolder, getBackupFolder, resumeBackupFolder, supportsFolderBackup,
} from './lib/draftFolderBackup'

async function accountAction(path: 'pair' | 'codes' | 'logout', body = {}) {
  const response = await fetch('/api/private-notes/' + path, {
    method: 'POST', credentials: 'same-origin', cache: 'no-store', redirect: 'error',
    headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  })
  if (!response.ok) throw new Error(response.status === 429
    ? t('尝试次数过多，请稍后重试。', 'Too many attempts. Try again later.')
    : path === 'pair' && [400, 401, 403, 404].includes(response.status)
      ? t('配对码无效或已过期，请重新获取。', 'The code is invalid or expired. Request a new one.')
      : t('连接失败，请稍后重试。', 'Connection failed. Please try again.'))
  return response.json()
}

function PrivateDraftControls() {
  const sync = usePrivateDraftSync()
  const [code, setCode] = useState('')
  const [invitation, setInvitation] = useState<{ code: string; expiresAt: string }>()
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  useEffect(() => {
    if (!invitation) return
    const timeout = Math.min(Date.parse(invitation.expiresAt) - Date.now(), 600000)
    const timer = window.setTimeout(() => setInvitation(undefined), Math.max(0, timeout))
    return () => window.clearTimeout(timer)
  }, [invitation])

  async function run(action: () => Promise<void>) {
    if (busy) return
    setBusy(true)
    setMessage('')
    try { await action() }
    catch (error) {
      setMessage(error instanceof Error && error.constructor === Error
        ? error.message : t('请求未完成，请检查网络后重试。', 'Check your connection and try again.'))
    } finally { setBusy(false) }
  }

  return <section className="private-draft-sync">
    {sync.status === 'checking' ? <p>{t('正在检查配对状态…', 'Checking pairing…')}</p>
      : sync.paired ? <>
        <div className="author-tool-actions">
          <button className="notes-backup-button" disabled={busy || sync.status === 'syncing'}
            onClick={() => void run(syncPrivateDrafts)}>{t('立即同步', 'Sync now')}</button>
          <button className="notes-backup-button" disabled={busy} onClick={() => void run(async () => {
            setInvitation(await accountAction('codes'))
          })}>{t('连接另一台设备', 'Pair another device')}</button>
          <button className="private-disconnect" disabled={busy} onClick={() => void run(async () => {
            if (!window.confirm(t('断开后停止同步，已下载到此浏览器的草稿仍会保留。继续吗？',
              'Stop syncing on this device? Downloaded drafts will stay in this browser.'))) return
            await accountAction('logout')
            setInvitation(undefined)
            await syncPrivateDrafts()
          })}>{t('断开这台设备', 'Disconnect this device')}</button>
        </div>
        {invitation && <p className="private-pair-code" role="status">
          <strong>{invitation.code}</strong>
          {t('请在另一台设备输入。配对码 10 分钟内有效，只能使用一次，请勿外传。', 'Enter this code on your other device. It works once for 10 minutes. Keep it private.')}
        </p>}
      </> : <>
        <p>{t('配对会上传本机全部草稿和图片，并下载其他设备的私稿。请只在自己的设备上配对。',
          'Pairing uploads all local drafts and images and downloads your other private drafts. Only pair a device you trust.')}</p>
        <form onSubmit={event => {
          event.preventDefault()
          if (!code.trim()) return
          void run(async () => {
            await accountAction('pair', { code: code.trim() })
            setCode('')
            await syncPrivateDrafts()
          })
        }}>
          <label>{t('一次性配对码', 'One-time pairing code')}
            <input name="pairCode" value={code} onChange={event => setCode(event.target.value)}
              required maxLength={64} autoComplete="one-time-code" autoCapitalize="characters" spellCheck={false} />
          </label>
          <button className="notes-backup-button" disabled={busy || !code.trim()}>{t('连接这台设备', 'Pair this device')}</button>
        </form>
        <p>{t('第一台设备从站主电脑生成配对码。之后可在已配对设备上点「连接另一台设备」。',
          'Use the site owner’s computer for the first code. After that, choose “Pair another device” on any paired device.')}</p>
      </>}
    {sync.error && <p role="alert">{t(sync.error, 'Sync incomplete. Check the connection and available space, then retry.')}</p>}
    {message && <p role="alert">{message}</p>}
  </section>
}

function FolderBackup() {
  const folder = useLiveQuery(() => getBackupFolder().catch(() => null), [])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)

  async function run(action: () => Promise<void>) {
    if (busy) return
    setBusy(true)
    setError(false)
    try { await action() }
    catch (reason) { if (!(reason instanceof DOMException && reason.name === 'AbortError')) setError(true) }
    finally { setBusy(false) }
  }

  return <div className="author-folder-backup">
    <h3>{t('自动备份到文件夹', 'Folder backups')}</h3>
    {folder ? <>
      <p>{folder.directory.name} · {t('保留最近三份 JSON 备份。', 'Keeps the last three JSON backups.')}</p>
      <p role="status">{folder.error ? t(folder.error, 'Cannot write backups. Check folder permissions and free space.')
        : folder.lastSaved ? t('上次备份 ', 'Last backup ') + new Date(folder.lastSaved).toLocaleString()
          : t('已连接，等待第一篇草稿。', 'Connected. Waiting for your first draft.')}</p>
      <div className="author-tool-actions">
        <button className="notes-backup-button" disabled={busy} onClick={() => void run(() => resumeBackupFolder(folder))}>
          {folder.error ? t('授权并备份', 'Authorize and back up') : t('立即备份', 'Back up now')}
        </button>
        <button disabled={busy} onClick={() => void run(disconnectBackupFolder)}>{t('停止自动备份', 'Stop folder backups')}</button>
      </div>
    </> : <>
      <p>{t('选择保存位置。写作台打开并成功同步后，会把有变化的记录和图片备份到专用子文件夹。',
        'Choose a location. After a successful sync with the desk open, changed entries and images are backed up to a dedicated subfolder.')}</p>
      <button className="notes-backup-button" disabled={busy || folder === null} onClick={() => void run(chooseBackupFolder)}>
        {t('选择备份文件夹', 'Choose backup folder')}
      </button>
    </>}
    {(error || folder === null) && <p role="alert">{t('请检查文件夹和浏览器写入权限，再重试。', 'Check folder and browser permissions, then retry.')}</p>}
  </div>
}

function BackupControls() {
  const input = useRef<HTMLInputElement>(null)
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)
  async function download() {
    if (busy) return
    setBusy(true)
    setStatus(t('正在准备备份…', 'Preparing backup…'))
    try {
      if (navigator.onLine) await syncPrivateDrafts()
      const sync = getPrivateDraftSyncState()
      const href = URL.createObjectURL(await exportNotesBackup())
      const link = document.createElement('a')
      link.href = href
      link.download = 'enze-garden-notes-' + new Date().toISOString().slice(0, 10) + '.json'
      link.click()
      window.setTimeout(() => URL.revokeObjectURL(href), 1000)
      setStatus(sync.status === 'synced' ? t('已导出同步后的草稿和图片。', 'Exported synced drafts and images.')
        : t('已导出此浏览器里的草稿和图片。', 'Exported drafts and images from this browser.'))
    } catch { setStatus(t('生成备份失败，请重试。', 'Could not create a backup. Try again.')) }
    finally { setBusy(false) }
  }
  async function restore(file?: File) {
    if (!file || busy) return
    setBusy(true)
    setStatus(t('正在导入备份…', 'Importing backup…'))
    try {
      const { imported, skipped } = await importNotesBackup(file)
      setStatus(t(`已导入 ${imported} 篇，保留本机同版或较新版本 ${skipped} 篇。`,
        `Imported ${imported} entries. Kept ${skipped} matching or newer local copies.`))
    } catch { setStatus(t('导入失败，请检查备份文件和本机存储空间。', 'Import failed. Check the file and local storage space.')) }
    finally { setBusy(false) }
  }
  return <section className="author-backup-controls">
    <p>{t('备份文件包含私稿和图片，未加密，请妥善保管。导入时保留较新版本，配对后会同步。',
      'The backup includes private drafts and images in an unencrypted file. Keep it safe. Imports keep the newer copy and sync on paired devices.')}</p>
    <div className="author-tool-actions">
      <button className="notes-backup-button" disabled={busy} onClick={() => void download()}><Download size={15} />{t('导出', 'Export')}</button>
      <button className="notes-backup-button" disabled={busy} onClick={() => input.current?.click()}><Upload size={15} />{t('导入', 'Import')}</button>
      <input ref={input} hidden type="file" accept="application/json,.json"
        onChange={event => { void restore(event.target.files?.[0]); event.target.value = '' }} />
    </div>
    {status && <p role="status">{status}</p>}
    {supportsFolderBackup && <FolderBackup />}
  </section>
}

export function DeskTools() {
  const sync = usePrivateDraftSync()
  const labels = {
    checking: t('检查配对中…', 'Checking pairing…'),
    syncing: t('正在同步…', 'Syncing…'),
    synced: t('已同步 ', 'Synced ') + (sync.lastSyncedAt ? new Date(sync.lastSyncedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''),
    unpaired: t('仅本机', 'Local only'),
    offline: t('离线', 'Offline'),
    error: t('同步未完成', 'Sync incomplete'),
  }
  return <aside className="desk-tools" aria-label={t('作者工具', 'Author tools')}>
    <details className="workspace-private-tools" name="desk-tools">
      <summary><RefreshCw size={15} aria-hidden="true" />{t('站主配对 · 私稿同步', 'Owner pairing · Draft sync')}<span>{labels[sync.status]}</span><ChevronDown size={15} aria-hidden="true" /></summary>
      <PrivateDraftControls />
    </details>
    <details className="workspace-backup-tools" name="desk-tools">
      <summary><FolderOpen size={16} aria-hidden="true" />{t('备份与恢复', 'Backup & restore')}<ChevronDown size={15} aria-hidden="true" /></summary>
      <BackupControls />
    </details>
  </aside>
}
