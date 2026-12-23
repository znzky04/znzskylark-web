import { usePrivateDraftSync } from '../../lib/privateDraftSync'
import { Link, Navigate, useLocation, useSearchParams } from 'react-router-dom'
import { useRef, useState } from 'react'
import { ArrowRight, ArrowUpRight, X } from 'lucide-react'
import { noteCategories } from '../../content/site'
import { getCategory } from '../../lib/notes'
import { searchLibraryNotes, useNotesLibrary } from '../../lib/useNotesLibrary'
import { NoteCard } from './NoteCard'
import { NotFoundPage } from './NotFoundPage'
import { SearchInput } from './SearchInput'
import { refreshCloudLibrary, useCloudLibrarySnapshot } from '../../lib/cloudLibraryRuntime'
import { refreshPublicPosts, usePublicPosts } from '../../lib/publicPosts'
import { bookmarkUrl, clearBookmark, useReadingBookmark } from '../pet/readingBookmark'
import { visibleBookmark } from './visibleBookmark'
import './reading-bookmark.css'
import '../../styles/journal-edition.css'

export function NotesHome({ routeCategory = '' }: { routeCategory?: string }) {
  const [searchParams, setSearchParams] = useSearchParams()
  const location = useLocation()
  const category = routeCategory || searchParams.get('category') || ''
  const categoryInfo = category ? getCategory(category) : undefined
  const query = searchParams.get('q') || ''
  const { paired } = usePrivateDraftSync()
  const library = useNotesLibrary()
  const bookmark = visibleBookmark(useReadingBookmark(), library)
  const [bookmarkError, setBookmarkError] = useState('')
  const firstTab = useRef<HTMLAnchorElement>(null)
  const cloud = useCloudLibrarySnapshot()
  const posts = usePublicPosts()
  const loadingOrUnavailable = posts.status !== 'ready' || ['connecting', 'error', 'offline'].includes(cloud.status)
  const categoryNotes = category ? library.filter((note) => note.category === category) : library
  const filtered = searchLibraryNotes(query, categoryNotes)

  function categoryUrl(id: string) {
    const params = new URLSearchParams()
    if (id) params.set('category', id)
    if (query) params.set('q', query)
    return '/notes' + (params.size ? `?${params}` : '')
  }

  function setQuery(value: string) {
    setSearchParams((current) => {
      const next = new URLSearchParams(current)
      if (value) next.set('q', value)
      else next.delete('q')
      return next
    }, { replace: true })
  }

  function removeBookmark() {
    try {
      clearBookmark()
      setBookmarkError('')
      firstTab.current?.focus({ preventScroll: true })
    } catch { setBookmarkError('书签暂时无法移除，请重试。') }
  }

  if (category === 'reflections') return <Navigate to="/notes/reflections" replace />
  if (category && !categoryInfo) return <NotFoundPage />

  return (
    <main className="notes-library journal-index">
      <header className="edition-cover">
        <div className="edition-cover-copy">
          <h1>记录<span>空间</span></h1>
          {paired && !category && <Link className="edition-message-link" to="/notes/new?category=messages">公开留言 <ArrowUpRight size={15} aria-hidden="true" /></Link>}
        </div>
        <Link className="edition-notebook" to={!paired ? '/notes/new?category=messages' : category ? '/notes/new?category=' + category : '/notes/new'}>
          <span className="edition-print" aria-hidden="true"><i /></span>
          <span className="edition-notebook-title">{!paired || category === 'messages' ? '写留言' : '写草稿'}<ArrowUpRight aria-hidden="true" /></span>
        </Link>
      </header>
      <div className="journal-catalog">
      {bookmark && <aside className="journal-bookmark" aria-label="阅读书签">
        <Link className="journal-bookmark__link" to={bookmarkUrl(bookmark)} state={{ notesReturnTo: location.pathname + location.search }}>
          <span className="journal-bookmark__label">继续读 · 第 {bookmark.passage + 1} 段</span>
          <span className="journal-bookmark__text"><strong>{bookmark.title}</strong>{bookmark.excerpt && <span>{bookmark.excerpt}</span>}</span>
          <ArrowRight size={17} aria-hidden="true"/>
        </Link>
        <button type="button" aria-label="移除目录书签" title="移除目录书签" onClick={removeBookmark}><X size={15}/></button>
      </aside>}
      {bookmarkError && <p className="notes-error" role="alert">{bookmarkError}</p>}
      <div className="notebook-controls">
        <nav className="notebook-tabs" aria-label="记录分类">
          <Link ref={firstTab} to={categoryUrl('')} aria-current={!category ? 'page' : undefined}>全部 <span>{library.length}</span></Link>
          {noteCategories.map((item) => <Link key={item.id} to={categoryUrl(item.id)} aria-current={category === item.id ? 'page' : undefined}>{item.label}<span>{library.filter((note) => note.category === item.id).length}</span></Link>)}
        </nav>
        <SearchInput value={query} onChange={setQuery} />
      </div>
      <section className="notebook-entries" aria-labelledby="notes-index-heading">
        {cloud.status === 'connecting' || posts.status === 'loading' ? <p className="notes-loading" role="status">正在更新公开记录…</p> : null}
        {posts.status === 'error' || cloud.status === 'error' || cloud.status === 'offline' ? <div className="notes-library-status" role="status"><p>{cloud.status === 'offline' ? '当前离线，先显示这台设备上可用的记录。' : '暂时无法更新公开记录，先显示已有内容。'}</p><button type="button" className="notes-text-button" onClick={() => { void refreshCloudLibrary(); void refreshPublicPosts() }}>重试加载</button></div> : null}
        <div className="notebook-index-heading"><h2 id="notes-index-heading">{categoryInfo?.label || '全部记录'}</h2><p role="status">{query.trim() ? '搜索结果 · ' : ''}{filtered.length} 篇</p></div>
        {filtered.length ? <div className="edition-contents" data-featured={!query.trim() && !category}>
          {filtered.map((note) => <NoteCard key={note.source + '-' + note.category + '-' + note.slug} note={note} query={query} returnTo={location.pathname + location.search} />)}
        </div> : loadingOrUnavailable ? null : <div className="notes-empty"><p>{query.trim() ? '没有找到匹配的记录。' : category ? '这个分类还没有记录。' : '这里还没有公开记录。'}</p>{query.trim() && <button type="button" className="notes-text-button" onClick={() => setQuery('')}>清除搜索</button>}</div>}
      </section>
      {!category && !query && <Link className="journal-reflections-link" to="/notes/reflections">我眼中的我 <ArrowUpRight size={14} aria-hidden="true" /></Link>}
      </div>
    </main>
  )
}
