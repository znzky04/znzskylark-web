import { Link } from 'react-router-dom'
import { CalendarDays, ChevronRight, FilePenLine } from 'lucide-react'
import type { AnyLibraryNote } from '../../lib/useNotesLibrary'

export function NoteCard({ note }: { note: AnyLibraryNote }) {
  return (
    <Link to={`/notes/${note.category}/${note.slug}`} className="note-index-row group block border-b border-[#1d2330]/10 py-6 transition">
      <div className="grid gap-4 sm:grid-cols-[128px_1fr_auto] sm:items-start">
        <div className="text-sm text-[#6f7885]"><span className="mb-2 inline-flex items-center gap-1"><CalendarDays size={14} /> {note.date}</span><span className="block font-semibold text-[#9a6514]">{note.categoryLabel}</span></div>
        <div><div className="flex items-center gap-2"><h3 className="balanced text-2xl font-black leading-tight text-[#1d2330]">{note.title}</h3>{note.source !== 'seed' ? <FilePenLine size={15} className="text-[#9a6514]" aria-label="可编辑的已发布记录" /> : null}</div>{note.summary ? <p className="pretty mt-3 text-sm leading-7 text-[#596473]">{note.summary}</p> : null}</div>
        <ChevronRight className="hidden text-[#1d2330]/35 transition group-hover:translate-x-1 group-hover:text-[#1d2330] sm:block" size={20} />
      </div>
    </Link>
  )
}
