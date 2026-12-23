import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { ArrowUpRight, LockKeyhole, PenLine, Search } from 'lucide-react'
import { t } from './i18n'
import { allNoteCategories } from './content/site'
import { canonicalDraft, deleteLocalNote, notesDb, noteVersion, type LocalNote } from './lib/localNotes'
import { getPrivateDraftSyncState, syncPrivateDrafts, usePrivateDraftSync } from './lib/privateDraftSync'
import {
  deletePublicPost, fetchPublicPost, hasPostEditKey, refreshPublicPosts, setEntryPin, usePublicPosts, type PostSummary,
} from './lib/publicPosts'
import { DeskTools } from './DeskTools'
import './desk.css'

type Shelf = 'drafts' | 'published' | 'reflections'
type Row = { local?: LocalNote; post?: PostSummary }

const isDraft = (note: LocalNote) => note.isDraft || (!note.publication && !note.publicPost)
const postId = (note: LocalNote) => note.publicPost?.id ?? note.id

// A paired device can manage a post even before its local copy has arrived.
// Preserve the original rich text (including embedded images) before withdrawing it.
async function keepCopy(post: PostSummary) {
  const copy = await notesDb.notes.filter(item => postId(item) === post.id).first()
  if (copy) return
  const full = await fetchPublicPost(post.category, post.id)
  if (!full || full.rev !== post.rev) throw new Error(t('记录已变化，请刷新后再试。', 'The entry changed. Refresh and review it first.'))
  await notesDb.transaction('rw', notesDb.notes, async () => {
    if (await notesDb.notes.filter(item => postId(item) === post.id).first()) return
    const version = noteVersion(full)
    await notesDb.notes.add({ ...version, isDraft: false, publication: version, publicPost: { id: post.id, rev: post.rev } })
  })
}

// Both the reading page and the desk use this action after explicit confirmation.
// Pull edits from other paired devices before making a fallback copy.
export async function removePublishedEntry(post: PostSummary) {
  await syncPrivateDrafts()
  if (getPrivateDraftSyncState().status !== 'synced') {
    throw new Error(t('请在写作台确认站主配对和私稿同步正常，再试一次。', 'Check owner pairing and draft sync at the desk first.'))
  }
  await keepCopy(post)
  await deletePublicPost(post)
  try {
    await notesDb.notes.filter(note => postId(note) === post.id).modify(note => {
      delete note.publicPost
      delete note.publication
      note.isDraft = true
    })
    await syncPrivateDrafts()
  } catch {
    return t('两站已删除公开记录，请到写作台检查本机私稿。', 'Deleted from both sites. Check the local draft at the desk.')
  }
  return getPrivateDraftSyncState().status === 'synced'
    ? t('已从两站删除公开记录，私稿已保留。', 'Deleted from both sites. A private draft is saved.')
    : t('两站已删除公开记录，私稿已存本机，等待同步。', 'Deleted from both sites. The local draft is waiting to sync.')
}

function RecordList({ rows, query, drafts = false }: { rows: Row[]; query: string; drafts?: boolean }) {
  const { paired } = usePrivateDraftSync()
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const term = query.trim().toLowerCase()
  const matches = rows.filter(({ local, post }) => !term || [local, post].some(note =>
    note && (note.title + '\n' + note.plainText).toLowerCase().includes(term)))
    .sort((a, b) => (b.post?.pinnedAt ?? '').localeCompare(a.post?.pinnedAt ?? '')
      || Date.parse((b.post ?? b.local!).updatedAt) - Date.parse((a.post ?? a.local!).updatedAt))

  async function togglePin(post: PostSummary) {
    if (busy || !paired) return
    setBusy(true)
    setMessage('')
    try {
      await setEntryPin(post.slug, !post.pinnedAt, post.rev)
    } catch (error) {
      setMessage(error instanceof Error && error.name === 'Error' ? error.message
        : t('请刷新后检查置顶状态。', 'Refresh to check the pin.'))
    } finally { setBusy(false) }
  }

  async function remove(note: LocalNote) {
    if (busy || note.publication || note.publicPost || !window.confirm(t(
      `删除私稿「${note.title}」及其图片？删除也会同步到已配对的设备。`,
      `Delete “${note.title}” and its images? This also removes the draft from paired devices.`,
    ))) return
    setBusy(true)
    setMessage('')
    try {
      await notesDb.transaction('rw', notesDb.notes, notesDb.assets, async () => {
        if (canonicalDraft(await notesDb.notes.get(note.id)) !== canonicalDraft(note)) throw new Error()
        await deleteLocalNote(note)
      })
      setMessage(t('已删除私稿。', 'Draft deleted.'))
    } catch {
      setMessage(t('未能删除，请确认草稿没有在其他页面修改。', 'Could not delete. Check whether the draft changed in another tab.'))
    } finally { setBusy(false) }
  }

  async function withdraw(post: PostSummary) {
    if (busy || !paired || !window.confirm(t(
      `从新旧两站删除公开记录「${post.title}」？私稿和图片会保留。`,
      `Delete “${post.title}” from both sites? A private draft and its images will be kept.`,
    ))) return
    setBusy(true)
    setMessage('')
    try {
      setMessage(await removePublishedEntry(post))
    } catch (error) {
      setMessage(error instanceof Error ? error.message : t('删除未确认，请刷新后核对。', 'Deletion not confirmed. Refresh to check.'))
    } finally { setBusy(false) }
  }

  return <>
    {message && <p className="desk-feedback" role="status">{message}</p>}
    {!matches.length && <div className="desk-empty">
      <p>{term ? t('没有找到匹配的记录。', 'No matching entries.')
        : drafts ? paired ? t('还没有私稿', 'No drafts yet')
          : t('留言草稿保存在本机，发表后所有人可见。', 'Message drafts stay in this browser. Published messages are public.') : t('这里还没有你能编辑的文章。', 'No posts you can edit here yet.')}</p>
    </div>}
    {matches.map(({ local, post }, i) => {
      const shown = post ?? local!
      const edit = local ?? shown
      const path = '/notes/' + edit.category + '/' + encodeURIComponent(edit.slug) + '/edit'
      const label = allNoteCategories.find(item => item.id === shown.category)?.label ?? shown.category
      const state = local?.isDraft && (local.publication || local.publicPost) ? t('未公开修改', 'Unpublished edits')
        : drafts ? paired ? t('私稿', 'Draft') : t('本机私稿', 'Local draft')
        : post ? t('已发表', 'Published') : t('本机副本', 'Local copy')
      return <article key={shown.id} className="author-record-row">
        <i aria-hidden="true">{String(i + 1).padStart(2, '0')}</i>
        <div className="desk-record">
          <Link className="author-record-title" to={path}>{shown.title}</Link>
          <p>{label}<span>{drafts && <LockKeyhole size={12} aria-hidden="true" />}{state}</span>
            {post?.pinnedAt && <span className="desk-pinned">{t('已置顶', 'Pinned')}</span>}
          </p>
        </div>
        <time dateTime={shown.updatedAt}>{shown.updatedAt.slice(0, 10).replaceAll('-', '.')}</time>
        <div className="desk-actions">
          <Link className="notes-detail-action" to={path} aria-label={t('编辑 ', 'Edit ') + shown.title}>{t('编辑', 'Edit')}</Link>
          {local && !local.publication && !local.publicPost && !post &&
            <button className="notes-text-button" disabled={busy} onClick={() => void remove(local)}>{t('删除草稿', 'Delete draft')}</button>}
          {paired && post && <button className="notes-text-button desk-pin" disabled={busy} onClick={() => void togglePin(post)}>
            {post.pinnedAt ? t('取消置顶', 'Unpin') : t('置顶', 'Pin')}
          </button>}
          {paired && post && <button className="notes-text-button" disabled={busy} onClick={() => void withdraw(post)}>{t('删除公开记录', 'Delete public entry')}</button>}
        </div>
      </article>
    })}
  </>
}

function Published({ local, query, special }: { local: LocalNote[]; query: string; special: boolean }) {
  const { paired } = usePrivateDraftSync()
  const scope = special ? 'reflections' : 'journal'
  const { posts, status } = usePublicPosts(scope)
  const records = new Map<string, Row>()
  for (const item of local) {
    if ((item.category === 'reflections') === special && !isDraft(item)) records.set(postId(item), { local: item })
  }
  for (const post of posts) {
    if ((post.category === 'reflections') !== special || !(paired || (post.category === 'messages' && hasPostEditKey(post.id)))) continue
    records.set(post.id, { post, local: local.find(item => postId(item) === post.id) })
  }
  if (status === 'loading') return <p className="desk-feedback" role="status">{t('正在读取文章…', 'Loading posts…')}</p>
  return <>
    {status === 'error' && <p className="desk-feedback" role="alert">
      {t('无法刷新公开文章。', 'Could not refresh posts. ')}
      <button onClick={() => void refreshPublicPosts(scope)}>{t('重试', 'Retry')}</button>
    </p>}
    <RecordList rows={[...records.values()]} query={query} />
  </>
}

export function Desk() {
  const { paired } = usePrivateDraftSync()
  const [shelf, setShelf] = useState<Shelf>('drafts')
  const [query, setQuery] = useState('')
  const stored = useLiveQuery(() => notesDb.notes.toArray().catch(() => null), [])
  const local = paired || !stored ? stored : stored.filter(note => note.category === 'messages')
  const drafts = local?.filter(isDraft)
  const visibleShelf = !paired && shelf === 'reflections' ? 'drafts' : shelf
  const tabs = [
    ['drafts', t('私稿', 'Drafts')],
    ['published', t('已发表', 'Published')],
    ['reflections', t('我眼中的我', 'Reflections')],
  ] as const

  return <main className="desk author-workspace">
    <header className="desk-heading">
      <div>
        <i className="desk-side" aria-hidden="true">Side B &nbsp; / &nbsp; Manuscripts</i>
        <h1>{t('写作台', 'Writing desk')}</h1>
      </div>
      <nav aria-label={t('开始写作', 'Start writing')}>
        {paired && <Link className="notes-new-entry" to="/notes/new"><PenLine size={17} aria-hidden="true" />{t('写一篇', 'New entry')}</Link>}
        <Link to="/notes/new?category=messages">{t('公开留言', 'Public message')}<ArrowUpRight size={15} aria-hidden="true" /></Link>
        {paired && <Link to="/notes/new?category=reflections">{t('写进「我眼中的我」', 'Write a reflection')}<ArrowUpRight size={15} aria-hidden="true" /></Link>}
      </nav>
    </header>
    <DeskTools />
    <section className="author-records" aria-label={t('可编辑的记录', 'Editable entries')}>
      <div className="desk-filters">
        <div role="group" aria-label={t('查看记录', 'Browse entries')}>
          {tabs.filter(([id]) => paired || id !== 'reflections').map(([id, name]) => <button key={id} data-shelf={id} aria-pressed={visibleShelf === id}
            onClick={() => { setShelf(id); setQuery('') }}>
            {name}{id === 'drafts' && drafts && <i>{drafts.length}</i>}
          </button>)}
        </div>
        <label><Search size={16} aria-hidden="true" />
          <input type="search" placeholder={t('搜索标题或正文', 'Search titles and text')} aria-label={t('搜索标题或正文', 'Search titles and text')}
            value={query} onChange={event => setQuery(event.target.value)} />
        </label>
      </div>
      {local === undefined ? <p className="desk-feedback" role="status">{t('正在读取草稿…', 'Loading drafts…')}</p>
        : local === null ? <p className="desk-feedback" role="alert">{t('无法读取本机草稿，请允许浏览器存储后重试。', 'Allow site storage in this browser and try again.')}</p>
        : visibleShelf === 'drafts' ? <RecordList rows={drafts!.map(item => ({ local: item }))} query={query} drafts />
        : <Published key={visibleShelf} local={local} query={query} special={visibleShelf === 'reflections'} />}
    </section>
  </main>
}
