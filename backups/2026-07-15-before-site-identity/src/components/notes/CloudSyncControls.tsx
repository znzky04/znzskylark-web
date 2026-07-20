import { useEffect, useState } from 'react'
import { Cloud, LogIn, LogOut, RefreshCw } from 'lucide-react'
import { Link } from 'react-router-dom'
import { getAuthorSession, syncAllLocalNotes } from '../../lib/cloudNotes'
import { supabase } from '../../lib/supabase'

export function CloudSyncControls() {
  const [signedIn, setSignedIn] = useState(false)
  const [status, setStatus] = useState('')

  useEffect(() => {
    void getAuthorSession().then((session) => setSignedIn(Boolean(session)))
    if (!supabase) return
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setSignedIn(Boolean(session)))
    return () => data.subscription.unsubscribe()
  }, [])

  async function sync() {
    setStatus('正在同步本地记录…')
    try {
      const count = await syncAllLocalNotes()
      setStatus(`已同步 ${count} 篇本地记录。`)
    } catch {
      setStatus('同步失败，请确认已登录且 SQL 脚本已运行。')
    }
  }

  async function signOut() {
    await supabase?.auth.signOut()
    setStatus('已退出作者模式。')
  }

  return (
    <div className="notes-ink-panel rounded-[26px] p-6">
      <p className="mb-3 flex items-center gap-2 text-sm uppercase tracking-[0.2em] text-[var(--gold)]"><Cloud size={15} />云端同步</p>
      <p className="text-sm leading-7 text-[var(--muted)]">{signedIn ? '已进入作者模式。保存过的本地记录会同步为公开文章。' : '登录后可同步和编辑记录。'}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        {signedIn ? <><button type="button" className="notes-cloud-button" onClick={() => void sync()}><RefreshCw size={15} />同步本地记录</button><button type="button" className="notes-cloud-button" onClick={() => void signOut()}><LogOut size={15} />退出</button></> : <Link to="/notes/author" className="notes-cloud-button"><LogIn size={15} />作者登录</Link>}
      </div>
      {status ? <p className="mt-4 text-xs leading-5 text-[var(--muted)]">{status}</p> : null}
    </div>
  )
}
