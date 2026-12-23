import { lazy, Suspense, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Pencil, Pin, PinOff, Trash2 } from 'lucide-react'
import { deleteLocalNote, notesDb, noteVersion } from '../../lib/localNotes'
import { hasPostEditKey, deletePublicPost, setPublicPin } from '../../lib/publicPosts'
import { usePrivateDraftSync } from '../../lib/privateDraftSync'
import { useLibraryNoteState } from '../../lib/useNotesLibrary'
import { deleteCloudNote } from '../../lib/cloudNotes'
import { useAuthorIdentity } from './useAuthorIdentity'
import { NotFoundPage } from './NotFoundPage'
import { NoteLoadState } from './NoteLoadState'
import { PageMetadata } from '../layout/RouteMetadata'
import '../../styles/journal-edition.css'

const RichNoteReader = lazy(() => import('./RichNoteReader'))

export function NoteDetailPage() {
  const { pathname } = useLocation()
  return <NoteDetail key={pathname} />
}

function NoteDetail() {
  const { category = '', slug = '' } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const { note, loading, error, retry, canPin, canDelete, pinnedAt } = useLibraryNoteState(category, slug)
  const localNote = note?.source === 'local' ? note : undefined
  const userId = useAuthorIdentity()
  const { paired } = usePrivateDraftSync()
  const canDeletePost = note?.source === 'public' && canDelete
  const ownsPublicPost = note?.source === 'public' && (canDeletePost || paired || (note.category === 'messages' && hasPostEditKey(note.id)))
  const ownsCloudNote = Boolean(userId && note?.source === 'cloud' && note.authorId === userId)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState('')
  const [pinning, setPinning] = useState(false)
  const [pinError, setPinError] = useState('')
  const [pinResult, setPinResult] = useState<boolean>()
  const pinned = pinResult ?? Boolean(pinnedAt)

  async function togglePin() {
    if (!canPin || pinning || deleting || note?.source !== 'public') return
    setPinning(true)
    setPinError('')
    try {
      setPinResult(Boolean(await setPublicPin(note, !pinned)))
    } catch (error) {
      setPinError(error instanceof Error && !(error instanceof TypeError) ? error.message : '暂时无法更改置顶状态，请稍后重试。')
    } finally { setPinning(false) }
  }

  async function removeNote() {
    if (pinning) return
    if (note?.source === 'public') {
      if (!canDeletePost || deleting || !window.confirm(`从新旧两站删除公开记录「${note.title}」？私稿和图片会保留。`)) return
      setDeleting(true)
      setDeleteError('')
      let withdrawn = false
      try {
        const linked = notesDb.notes.filter(draft => (draft.publicPost?.id ?? draft.id) === note.id)
        await notesDb.transaction('rw', notesDb.notes, async () => {
          if (await linked.clone().first()) return
          const version = noteVersion(note)
          await notesDb.notes.add({ ...version, isDraft: false, publication: version, publicPost: { id: note.id, rev: note.rev } })
        })
        await deletePublicPost(note)
        withdrawn = true
        await linked
          .modify(draft => { delete draft.publicPost; delete draft.publication; draft.isDraft = true })
        navigate(returnTo)
      } catch (error) {
        setDeleteError(withdrawn ? '文章已撤下，但本机草稿状态未能更新。' : error instanceof Error ? error.message : '暂时无法撤下文章。')
      } finally { setDeleting(false) }
      return
    }
    if (!note || note.source !== 'cloud' || !ownsCloudNote || deleting ||
      !window.confirm(`删除公开文章“${note.title}”及其在本机的副本？此操作无法撤销。`)) return
    setDeleting(true)
    setDeleteError('')
    let cloudDeleted = false
    try {
      const result = await deleteCloudNote(note.id)
      if (result !== 'deleted') {
        setDeleteError(result === 'signed-out' ? '请先登录作者账户，再删除云端文章。' : '云端尚未配置，文章和本机副本均已保留。')
        return
      }
      cloudDeleted = true
      await deleteLocalNote({ id: note.id })
      navigate(returnTo)
    } catch {
      setDeleteError(cloudDeleted ? '云端文章已删除，本机副本清理失败。请到作者工作区检查。' : '删除未完成，本机副本已保留。请检查网络或作者权限后重试。')
    } finally { setDeleting(false) }
  }

  if (!note && (loading || error)) return <NoteLoadState error={error} retry={retry} />
  if (!note) return <NotFoundPage />
  const categoryUrl = note.category === 'reflections' ? '/notes/reflections' : `/notes?category=${note.category}`
  const returnTo = location.state?.notesReturnTo || categoryUrl

  return (
    <main className="notes-library notes-reading page-width edition-article">
      {note.category !== 'reflections' && <PageMetadata title={note.title} description={note.summary} />}
      <article className="notes-article">
        <div className="notes-article-navigation">
          <Link className="notes-back-link" to={returnTo}><ArrowLeft size={16} />返回记录</Link>
          {((localNote && (paired || note.category === 'messages')) || (ownsCloudNote && paired) || ownsPublicPost || canPin) && <div className="notes-article-actions">
            {((localNote && (paired || note.category === 'messages')) || (ownsCloudNote && paired) || ownsPublicPost) && <Link to={`/notes/${note.category}/${note.slug}/edit`} state={location.state} className="notes-detail-action"><Pencil size={15} />编辑</Link>}
            {canPin && <button type="button" disabled={pinning || deleting} onClick={() => void togglePin()} className="notes-detail-action notes-detail-action--pin">
              {pinned ? <PinOff size={15} /> : <Pin size={15} />}{pinned ? '取消置顶' : '置顶'}
            </button>}
            {ownsCloudNote && <button type="button" disabled={deleting} onClick={() => void removeNote()} className="notes-detail-action notes-detail-action--danger"><Trash2 size={15} />{deleting ? '正在删除…' : '删除'}</button>}
            {canDeletePost && <button type="button" disabled={deleting || pinning} onClick={() => void removeNote()} className="notes-detail-action notes-detail-action--danger"><Trash2 size={15} />{deleting ? '正在删除…' : '删除公开记录'}</button>}
          </div>}
        </div>
        {deleteError && <p className="notes-error" role="alert">{deleteError}</p>}
        {pinError && <p className="notes-error" role="alert">{pinError}</p>}
        <div className="notes-paper">
          <header className="notes-article-heading">
            <Link to={categoryUrl} className="notes-eyebrow">{note.categoryLabel}</Link>
            <h1>{note.title}</h1>
            <p className="notes-article-date"><time dateTime={note.date}>{note.date}</time>{note.source === 'public' && (note.category === 'messages' ? ' · 公开留言' : ' · 公开记录')}{localNote ? ` · 更新于 ${localNote.updatedAt.slice(0, 10)}` : ''}</p>
            {note.summary ? <p className="notes-article-summary">{note.summary}</p> : null}
          </header>
          {'cover' in note && note.cover ? <img className="notes-article-cover" src={note.cover} alt="" /> : null}
          <div className="notes-article-body">
            {note.source === 'seed'
              ? <div className="content-prose"><ReactMarkdown remarkPlugins={[remarkGfm]}>{note.body}</ReactMarkdown></div>
              : <Suspense fallback={<p className="notes-loading" role="status">正在打开这篇记录…</p>}>
                  <RichNoteReader key={note.id} note={note} />
                </Suspense>}
          </div>
        </div>
      </article>
    </main>
  )
}
