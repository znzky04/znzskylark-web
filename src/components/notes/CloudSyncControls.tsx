import { useState } from 'react'
import { LogOut, RefreshCw } from 'lucide-react'
import { refreshCloudLibrary } from '../../lib/cloudLibraryRuntime'
import { supabase } from '../../lib/supabase'

export function CloudSyncControls() {
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)

  async function sync() {
    setBusy(true)
    setStatus('正在刷新公开记录…')
    try {
      const refreshed = await refreshCloudLibrary()
      setStatus(refreshed ? '公开记录已更新。' : '暂时无法连接云端。')
    } catch {
      setStatus('同步失败，请检查网络和账号权限后重试。本地记录仍保留。')
    } finally {
      setBusy(false)
    }
  }

  async function signOut() {
    setBusy(true)
    try {
      const result = await supabase?.auth.signOut()
      if (result?.error) throw result.error
    } catch {
      setStatus('退出失败，请检查网络后重试。')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="author-cloud-controls">
      <p>已登录。草稿保存在这台设备，编辑器内可主动发布。</p>
      <div className="author-tool-actions">
        <button type="button" className="notes-cloud-button" disabled={busy} onClick={() => void sync()}><RefreshCw size={15} />刷新公开记录</button>
        <button type="button" className="notes-cloud-button" disabled={busy} onClick={() => void signOut()}><LogOut size={15} />退出</button>
      </div>
      {status ? <p className="author-tool-status" role="status">{status}</p> : null}
    </div>
  )
}
