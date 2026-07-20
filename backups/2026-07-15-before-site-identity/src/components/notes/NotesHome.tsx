import { useState } from 'react'
import type { CSSProperties } from 'react'
import { motion } from 'motion/react'
import { Link } from 'react-router-dom'
import { BookOpen, PenLine, Plus } from 'lucide-react'
import { noteCategories, siteConfig } from '../../content/site'
import { searchLibraryNotes, useNotesLibrary } from '../../lib/useNotesLibrary'
import { NoteCard } from './NoteCard'
import { SearchInput } from './SearchInput'
import { NotesBackupControls } from './NotesBackupControls'
import { CloudSyncControls } from './CloudSyncControls'

export function NotesHome() {
  const [query, setQuery] = useState('')
  const library = useNotesLibrary()
  const filtered = searchLibraryNotes(query, library)
  const latest = library[0]

  return (
    <main className="notes-library relative z-10 min-h-screen px-4 pb-20 pt-24 sm:px-5" style={{ '--site-bg': `url(${siteConfig.notesBackground})` } as CSSProperties}>
      <section className="mx-auto max-w-6xl min-w-0">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }} className="notes-library__masthead">
          <div>
            <p>ENZE'S NOTEBOOK</p>
            <h1>记录空间</h1>
          </div>
          <Link to="/notes/new" className="notes-new-entry"><Plus size={17} />新记录</Link>
        </motion.div>

        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
          <section className="notes-paper rounded-[28px] px-6 py-7 shadow-[0_24px_80px_rgba(0,0,0,0.18)] sm:px-9 sm:py-9">
            <div className="mb-7 flex flex-col gap-5 border-b border-[#1d2330]/10 pb-6 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <p className="notes-eyebrow">Recent writing</p>
                <h2 className="notes-list-title">最近写下的东西</h2>
              </div>
              <div className="w-full max-w-md"><SearchInput value={query} onChange={setQuery} light /></div>
            </div>
            {filtered.length > 0 ? <div>{filtered.map((note) => <NoteCard key={`${note.source}-${note.category}-${note.slug}`} note={note} />)}</div> : <p className="py-10 text-[#596473]">还没有匹配的记录。</p>}
          </section>

          <aside className="space-y-5">
            <div className="notes-ink-panel rounded-[26px] p-6">
              <p className="mb-4 flex items-center gap-2 text-sm uppercase tracking-[0.2em] text-[var(--gold)]"><PenLine size={15} />写作入口</p>
              <p className="leading-8 text-[var(--muted)]">选好分类后就直接写。标题、正文和图片会自动保存在当前浏览器。</p>
            </div>
            <div className="notes-paper rounded-[26px] p-6">
              <p className="mb-4 flex items-center gap-2 text-sm uppercase tracking-[0.2em] text-[#9a6514]"><BookOpen size={15} />分类</p>
              <div className="divide-y divide-[#1d2330]/10">
                {noteCategories.map((category) => <Link key={category.id} to={`/notes/${category.id}`} className="block py-3 transition hover:pl-2"><span className="font-black" style={{ color: category.accent }}>{category.label}</span><span className="mt-1 block text-sm leading-6 text-[#596473]">{category.description}</span></Link>)}
              </div>
            </div>
            <NotesBackupControls />
            <CloudSyncControls />
            {latest ? <div className="notes-ink-panel rounded-[26px] p-6"><p className="notes-eyebrow">Latest</p><Link to={`/notes/${latest.category}/${latest.slug}`} className="mt-3 block"><h3 className="text-2xl font-black leading-tight">{latest.title}</h3><p className="mt-3 text-sm text-[var(--muted)]">{latest.date} · {latest.categoryLabel}</p></Link></div> : null}
          </aside>
        </div>
      </section>
    </main>
  )
}
