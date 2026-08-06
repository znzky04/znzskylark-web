import type { CSSProperties } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { motion } from 'motion/react'
import { Link } from 'react-router-dom'
import { noteCategories } from '../../../content/site'
import { useNotesLibrary } from '../../../lib/useNotesLibrary'

export function NotesPortalSection() {
  const latestNotes = useNotesLibrary().slice(0, 3)

  return (
    <section className="notes-signals px-5 py-20">
      <div className="mx-auto max-w-7xl">
        <div className="notes-signals__heading">
          <p>RECORD / SPACE</p>
          <Link to="/notes" aria-label="进入所有记录">
            所有记录 <ArrowUpRight size={16} />
          </Link>
        </div>

        <div className="notes-signals__layout">
          <nav className="notes-signals__categories" aria-label="记录分类">
            {noteCategories.map((category) => (
              <Link key={category.id} to={`/notes/${category.id}`} style={{ '--category-accent': category.accent } as CSSProperties}>
                {category.label}
              </Link>
            ))}
          </nav>

          <div className="notes-signals__list">
            {latestNotes.map((note, index) => (
              <motion.div
                key={`${note.category}-${note.slug}`}
                initial={{ opacity: 0, x: 28 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, margin: '-80px' }}
                transition={{ duration: 0.52, delay: index * 0.08, ease: [0.22, 1, 0.36, 1] }}
              >
                <Link
                  className="notes-signals__entry"
                  to={`/notes/${note.category}/${note.slug}`}
                  style={{ '--note-accent': noteCategories.find((category) => category.id === note.category)?.accent ?? '#ffd36f' } as CSSProperties}
                >
                  <span>{note.date.slice(5).replace('-', '.')}</span>
                  <h2>{note.title}</h2>
                  {note.summary ? <p>{note.summary}</p> : null}
                  <ArrowUpRight size={19} />
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
