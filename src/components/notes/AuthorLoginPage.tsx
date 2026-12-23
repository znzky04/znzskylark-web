import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, LogIn, Pencil, Plus } from 'lucide-react'
import { useAuthorIdentity } from './useAuthorIdentity'
import { supabase } from '../../lib/supabase'
import { searchLibraryNotes, useNotesLibrary } from '../../lib/useNotesLibrary'
import { CloudSyncControls } from './CloudSyncControls'
import { NotesBackupControls } from './NotesBackupControls'
import { PrivateDraftControls } from './PrivateDraftControls'
import { usePrivateDraftSync } from '../../lib/privateDraftSync'
import { SearchInput } from './SearchInput'
import { deleteLocalNote } from '../../lib/localNotes'
import { useCloudLibrarySnapshot } from '../../lib/cloudLibraryRuntime'
import { hasPostEditKey } from '../../lib/publicPosts'
import '../../styles/journal-workspace.css'

export function AuthorLoginPage() {
  const userId = useAuthorIdentity()
  const sync = usePrivateDraftSync()
  const library = useNotesLibrary(true, Boolean(userId) || sync.paired)
  const cloud = useCloudLibrarySnapshot(userId ? 'all' : 'journal')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [status, setStatus] = useState('')
  const [signingIn, setSigningIn] = useState(false)
  const [query, setQuery] = useState('')
  const writableNotes = library.filter((note) => (sync.paired || note.category === 'messages') && (note.source === 'local' ||
    (note.source === 'public' && (hasPostEditKey(note.id) || sync.paired)) ||
    (userId && note.source === 'cloud' && note.authorId === userId)))
  const filtered = searchLibraryNotes(query, writableNotes)

  async function signIn(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!supabase || signingIn) return
    setSigningIn(true)
    setStatus('')
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) throw error
      setPassword('')
    } catch {
      setStatus('登录失败，请检查邮箱、密码和网络后重试。')
    } finally {
      setSigningIn(false)
    }
  }

  async function removeDraft(note: Extract<typeof library[number], { source: 'local' }>) {
    if (!window.confirm(`删除草稿“${note.title}”及其图片？已配对设备联网后也会同步删除。`)) return
    try { await deleteLocalNote(note) }
    catch { setStatus('删除草稿失败，请重试。') }
  }

  return (
    <main className="notes-library author-workspace page-width">
      <Link to="/notes" className="notes-back-link"><ArrowLeft size={16} />返回记录</Link>
      <header className="notebook-heading">
        <div><h1>写作<span>区</span></h1></div>
        <div className="author-writing-links">
          {sync.paired && <Link to="/notes/new" className="notes-new-entry"><Plus size={17} />写一篇</Link>}
          <Link to="/notes/new?category=messages">写公开留言</Link>
          {sync.paired && <Link to="/notes/new?category=reflections">写进「我眼中的我」</Link>}
        </div>
      </header>
      <div className="author-workspace-layout">
        <section className="author-records" aria-label="可编辑的记录">
          <div className="notebook-search"><h2>我的记录 <span>{writableNotes.length}</span></h2><SearchInput value={query} onChange={setQuery} /></div>
          {filtered.length ? filtered.map((note) => {
            const published = note.source === 'public' || note.source === 'cloud' || (note.source === 'local' && (Boolean(note.publication || note.publicPost) || cloud.notes.some(item => item.id === note.id)))
            const label = published ? (note.source === 'local' && note.isDraft ? '有本地修改' : '已有公开版本') : sync.paired ? '私密草稿' : '本机草稿'
            const editPath = `/notes/${note.category}/${note.slug}/edit`
            return (
            <article key={note.source + '-' + note.category + '-' + note.slug} className="author-record-row">
              <div><Link to={editPath} className="author-record-title">{note.title}</Link><p>{note.categoryLabel} · {note.date} · {label}</p></div>
              <Link to={editPath} className="notes-detail-action" aria-label={`编辑：${note.title}`}><Pencil size={15} />编辑</Link>
              {note.source === 'local' && !published && <button type="button" className="notes-text-button" onClick={() => void removeDraft(note)}>删除草稿</button>}
            </article>
          )}) : <p className="notes-empty">{query.trim() ? '没有找到匹配的记录。' : sync.paired ? '还没有可编辑的记录，可以写一篇或导入备份。' : '留言草稿保存在本机，发表后所有人可见。'}</p>}
        </section>
        <aside className="author-workspace-tools" aria-label="作者工具">
          <section className="author-tool-section">
            <h2>给我留言</h2>
            <Link to="/notes/new?category=messages" className="notes-backup-button">写公开留言</Link>
          </section>
          <details className="workspace-private-tools"><summary>站主配对 · 私稿同步</summary><PrivateDraftControls /></details>
          {supabase && <details className="workspace-private-tools"><summary>管理旧版发布账号</summary>
            {userId === undefined ? <p role="status">正在读取登录状态…</p> : userId ? <CloudSyncControls /> : <>
              <form className="author-login-form" onSubmit={(event) => void signIn(event)}>
                <label>邮箱<input required type="email" value={email} onChange={(event) => setEmail(event.target.value)} className="notes-auth-input" autoComplete="email" /></label>
                <label>密码<input required type="password" value={password} onChange={(event) => setPassword(event.target.value)} className="notes-auth-input" autoComplete="current-password" /></label>
                <button className="notes-save-button" type="submit" disabled={signingIn}><LogIn size={16} />{signingIn ? '正在登录…' : '作者登录'}</button>
              </form>
            </>}
            {status ? <p className="author-tool-status" role="status">{status}</p> : null}
          </details>}
          <section className="author-tool-section"><h2>备份与恢复</h2><NotesBackupControls /></section>
        </aside>
      </div>
    </main>
  )
}
