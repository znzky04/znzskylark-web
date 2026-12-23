import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import type { JSONContent } from '@tiptap/core'
import { notePinTime, type AnyLibraryNote } from '../../lib/useNotesLibrary'

function firstParagraph(node: JSONContent): string {
  if (node.type === 'paragraph' || node.type === 'heading') {
    return node.content?.map(child => child.type === 'hardBreak' ? ' ' : child.text ?? '').join('').trim() ?? ''
  }
  for (const child of node.content ?? []) {
    const paragraph = firstParagraph(child)
    if (paragraph) return paragraph
  }
  return ''
}

function noteExcerpt(note: AnyLibraryNote, query: string) {
  const body = note.source === 'seed' ? note.body : note.plainText
  const hit = query ? body.toLowerCase().indexOf(query.toLowerCase()) : -1
  if (hit >= 0) {
    const start = Math.max(0, hit - 24)
    const end = Math.min(body.length, hit + query.length + 48)
    return (start ? '…' : '') + body.slice(start, end) + (end < body.length ? '…' : '')
  }
  const intro = note.summary || (note.source === 'seed' ? body.split(/\n\s*\n/, 1)[0] : firstParagraph(note.content)) || body
  const characters = Array.from(intro)
  return characters.length > 80 ? characters.slice(0, 80).join('') + '…' : intro
}

function highlight(text: string, query: string) {
  if (!query) return text
  const hit = text.toLowerCase().indexOf(query.toLowerCase())
  if (hit < 0) return text
  const end = hit + query.length
  return <>{text.slice(0, hit)}<mark>{text.slice(hit, end)}</mark>{text.slice(end)}</>
}

export function NoteCard({ note, returnTo, query = '' }: { note: AnyLibraryNote; returnTo?: string; query?: string }) {
  const term = query.trim()
  const excerpt = noteExcerpt(note, term)
  return (
    <Link to={'/notes/' + note.category + '/' + note.slug} state={{ notesReturnTo: returnTo }} className="note-index-row">
      <div className="note-index-meta"><span>{notePinTime(note) && <strong className="note-index-pin">置顶</strong>}{note.categoryLabel}</span><time dateTime={note.date}>{note.date}</time></div>
      <div className="note-index-copy">
        <h3>{highlight(note.title, term)}</h3>
        {excerpt && <p className={!term && !note.summary ? 'note-first-paragraph' : undefined}>{highlight(excerpt, term)}</p>}
      </div>
      <ArrowUpRight size={21} aria-hidden="true" />
    </Link>
  )
}
