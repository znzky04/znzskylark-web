import { useState, type CSSProperties, type KeyboardEvent } from 'react'
import { motion } from 'motion/react'
import { visualArchiveItems } from '../../../content/home'

export function VisualArchive() {
  const [activeIndex, setActiveIndex] = useState(2)
  const activeItem = visualArchiveItems[activeIndex]

  const moveFocus = (direction: number) => {
    setActiveIndex((index) => (index + direction + visualArchiveItems.length) % visualArchiveItems.length)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      event.preventDefault()
      moveFocus(-1)
    }

    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      event.preventDefault()
      moveFocus(1)
    }
  }

  return (
    <section className="visual-archive px-5 py-20" aria-label="视觉典藏">
      <div
        className={`visual-archive__stage visual-archive__stage--${activeItem.tone} mx-auto max-w-[1500px]`}
        onKeyDown={handleKeyDown}
        tabIndex={0}
      >
        <div className="visual-archive__light" aria-hidden="true" />
        <div className="visual-archive__type" aria-hidden="true">ARCHIVE</div>
        <div className="visual-archive__counter" aria-live="polite">
          <span>{String(activeIndex + 1).padStart(2, '0')}</span>
          <i />
          <small>{String(visualArchiveItems.length).padStart(2, '0')}</small>
        </div>

        <div className="visual-archive__cards">
          {visualArchiveItems.map((item, index) => {
            const active = index === activeIndex
            return (
              <motion.button
                key={item.id}
                type="button"
                className={`visual-archive__card visual-archive__card--${item.tone} ${active ? 'is-active' : ''}`}
                style={{ '--archive-index': index } as CSSProperties}
                onFocus={() => setActiveIndex(index)}
                onMouseEnter={() => setActiveIndex(index)}
                onClick={() => setActiveIndex(index)}
                whileTap={{ scale: 0.985 }}
                aria-pressed={active}
                aria-label={`查看${item.title}`}
              >
                <img src={item.src} alt="" />
                <span className="visual-archive__card-glow" aria-hidden="true" />
              </motion.button>
            )
          })}
        </div>

        <motion.div
          key={activeItem.id}
          className="visual-archive__caption"
          initial={{ opacity: 0, y: 14, filter: 'blur(7px)' }}
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
        >
          <p>{activeItem.meta}</p>
          <h2>{activeItem.title}</h2>
        </motion.div>

        <div className="visual-archive__controls" aria-label="视觉典藏控制">
          <button type="button" onClick={() => moveFocus(-1)} aria-label="上一张">←</button>
          <button type="button" onClick={() => moveFocus(1)} aria-label="下一张">→</button>
        </div>
      </div>
    </section>
  )
}
