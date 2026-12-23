import { useEffect, useState, type FormEvent } from 'react'
import { syncPrivateDrafts, usePrivateDraftSync } from '../../lib/privateDraftSync'

async function accountAction(path: string, body: object = {}) {
  const response = await fetch('/api/private-notes/' + path, {
    method: 'POST', credentials: 'same-origin', cache: 'no-store',
    headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  })
  if (!response.ok) throw new Error(response.status === 429 ? '尝试次数过多，请稍后重试。'
    : path === 'pair' && [400, 401, 403, 404].includes(response.status) ? '配对码无效或已过期，请重新获取。'
    : '暂时无法连接服务器，请稍后重试。')
  return response.json()
}

export function PrivateDraftControls() {
  const sync = usePrivateDraftSync()
  const [code, setCode] = useState('')
  const [invitation, setInvitation] = useState<{ code: string; expiresAt: string }>()
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  useEffect(() => {
    if (!invitation) return
    const timer = window.setTimeout(() => setInvitation(undefined), 600000)
    return () => window.clearTimeout(timer)
  }, [invitation])

  async function action(task: () => Promise<void>) {
    if (busy) return
    setBusy(true)
    setMessage('')
    try { await task() }
    catch (error) { setMessage(error instanceof Error ? error.message : '操作未完成，请重试。') }
    finally { setBusy(false) }
  }

  function pair(event: FormEvent) {
    event.preventDefault()
    void action(async () => {
      await accountAction('pair', { code: code.trim() })
      setCode('')
      await syncPrivateDrafts()
    })
  }

  return <section className="author-tool-section private-draft-sync">
    <h2>私密草稿同步</h2>
    {sync.paired ? <>
      <p role="status">{sync.status === 'synced' && sync.lastSyncedAt
        ? '已同步到服务器和本机 · ' + new Date(sync.lastSyncedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        : sync.status === 'syncing' ? '正在同步草稿和图片…'
        : sync.status === 'offline' ? '当前离线。恢复连接后会继续同步。' : sync.error || '正在检查服务器上的草稿…'}</p>
      <div className="author-tool-actions">
        <button type="button" disabled={busy} className="notes-backup-button" onClick={() => void action(syncPrivateDrafts)}>立即同步</button>
        <button type="button" disabled={busy} className="notes-backup-button" onClick={() => void action(async () => setInvitation(await accountAction('codes')))}>连接另一台设备</button>
      </div>
      {invitation && <p className="private-pair-code" role="status">在另一台设备的写作区输入 <strong>{invitation.code}</strong>。配对码 10 分钟内有效，只能使用一次。</p>}
      <button type="button" className="private-disconnect" disabled={busy} onClick={() => void action(async () => {
        if (!window.confirm('断开后将停止同步，已经下载到此浏览器的草稿仍会保留。')) return
        await accountAction('logout')
        setInvitation(undefined)
        await syncPrivateDrafts()
      })}>断开这台设备</button>
    </> : <>
      <p>连接后，此浏览器已有的草稿和图片会上传到你的私人空间，其他已连接设备的草稿也会保存到这里。</p>
      <form className="author-login-form" onSubmit={pair}>
        <label>一次性配对码<input name="pairCode" value={code} autoCapitalize="characters" autoComplete="one-time-code" spellCheck={false} maxLength={96} onChange={e => setCode(e.target.value)} required /></label>
        <button className="notes-backup-button" disabled={busy || !code.trim()}>连接这台设备</button>
      </form>
      <p>第一台设备从站主电脑生成配对码。之后可在已连接的设备上点「连接另一台设备」。</p>
      {sync.error && <p role="status">{sync.error}</p>}
    </>}
    {message && <p role="alert">{message}</p>}
  </section>
}
