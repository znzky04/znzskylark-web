import type { CSSProperties } from 'react'
import { ArrowUpRight, BookOpenText } from 'lucide-react'
import { motion } from 'motion/react'
import { Link } from 'react-router-dom'
import { noteCategories } from '../../../content/site'
import { useNotesLibrary } from '../../../lib/useNotesLibrary'

export function NotesPortalSection() {
  const latestNotes = useNotesLibrary().slice(0, 3)

  return (
    <section className="notes-gateway" aria-labelledby="notes-gateway-title">
      <div className="notes-gateway__backdrop" aria-hidden="true">
        <img src="/images/backgrounds/notes-school-sunset.png" alt="" loading="lazy" />
      </div>
      <div className="notes-gateway__veil" aria-hidden="true" />

      <div className="notes-gateway__inner">
        <header className="notes-gateway__heading">
          <span>RECORD / SPACE</span>
          <h2 id="notes-gateway-title">记录空间</h2>
          <Link to="/notes" data-magnetic>进入全部记录 <ArrowUpRight size={18} aria-hidden="true" /></Link>
        </header>

        <div className="notes-gateway__panorama">
          <nav className="notes-gateway__categories" aria-label="记录分类">
            {noteCategories.map((category, index) => (
              <motion.div
                key={category.id}
                initial={{ opacity: 0, x: -22 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, margin: '-8%' }}
                transition={{ duration: 0.48, delay: index * 0.08 }}
              >
                <Link
                  to={`/notes/${category.id}`}
                  style={{ '--category-accent': category.accent } as CSSProperties}
                  data-magnetic
                >
                  <span>0{index + 1}</span>
                  <strong>{category.label}</strong>
                </Link>
              </motion.div>
            ))}
          </nav>

          <div className="notes-gateway__portal" aria-hidden="true">
            <span /><span /><span />
            <BookOpenText size={30} />
          </div>

          <div className="notes-gateway__latest">
            {latestNotes.map((note, index) => (
              <motion.div
                key={`${note.category}-${note.slug}`}
                initial={{ opacity: 0, y: 26 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-8%' }}
                transition={{ duration: 0.56, delay: index * 0.1, ease: [0.22, 1, 0.36, 1] }}
              >
                <Link className="notes-gateway__entry" to={`/notes/${note.category}/${note.slug}`}>
                  <time dateTime={note.date}>{note.date.slice(5).replace('-', '.')}</time>
                  <h3>{note.title}</h3>
                  {note.summary ? <p>{note.summary}</p> : null}
                  <ArrowUpRight size={18} aria-hidden="true" />
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
