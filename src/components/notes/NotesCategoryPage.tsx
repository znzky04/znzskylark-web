import { useState } from 'react'
import type { CSSProperties } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, PenLine } from 'lucide-react'
import { getCategory } from '../../lib/notes'
import { siteConfig } from '../../content/site'
import { searchLibraryNotes, useNotesInCategory } from '../../lib/useNotesLibrary'
import { NoteCard } from './NoteCard'
import { SearchInput } from './SearchInput'
import { NotFoundPage } from './NotFoundPage'

export function NotesCategoryPage() {
  const { category = '' } = useParams()
  const categoryInfo = getCategory(category)
  const [query, setQuery] = useState('')
  const categoryNotes = useNotesInCategory(category)
  const filtered = searchLibraryNotes(query, categoryNotes)

  if (!categoryInfo) return <NotFoundPage />

  return (
    <main className="notes-library relative z-10 min-h-screen px-4 pb-20 pt-28 sm:px-5" style={{ '--site-bg': `url(${siteConfig.notesBackground})` } as CSSProperties}>
      <section className="mx-auto max-w-5xl">
        <Link className="mb-8 inline-flex items-center gap-2 text-sm text-[var(--muted)] transition hover:text-[var(--ink)]" to="/notes"><ArrowLeft size={16} />返回记录空间</Link>
        <div className="notes-paper overflow-hidden rounded-[30px] shadow-[0_24px_80px_rgba(0,0,0,0.18)]">
          <div className="border-b border-[#1d2330]/10 p-7 sm:p-10">
            <div className="flex flex-wrap items-start justify-between gap-6"><div><p className="notes-eyebrow">{categoryInfo.id}</p><h1 className="notes-category-title">{categoryInfo.label}</h1><p className="mt-5 max-w-2xl text-base leading-8 text-[#596473]">{categoryInfo.description}</p></div><Link to={`/notes/new?category=${categoryInfo.id}`} className="notes-new-entry"><PenLine size={16} />写一篇</Link></div>
            <div className="mt-8 max-w-xl"><SearchInput value={query} onChange={setQuery} light /></div>
          </div>
          <div className="p-7 pt-2 sm:p-10 sm:pt-3">{filtered.length > 0 ? filtered.map((note) => <NoteCard key={`${note.source}-${note.category}-${note.slug}`} note={note} />) : <p className="py-10 text-[#596473]">这个分类里还没有匹配的记录。</p>}</div>
        </div>
      </section>
    </main>
  )
}
