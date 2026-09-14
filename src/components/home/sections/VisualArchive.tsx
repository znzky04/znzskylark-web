import { useEffect, useRef, useState, type CSSProperties, type FocusEvent, type KeyboardEvent, type PointerEvent } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { visualArchiveItems } from '../../../content/home'

export function VisualArchive() {
  const [activeIndex, setActiveIndex] = useState(2)
  const [paused, setPaused] = useState(false)
  const dragStart = useRef<number | null>(null)
  const activeItem = visualArchiveItems[activeIndex]

  const moveFocus = (direction: number) => {
    setActiveIndex((index) => (index + direction + visualArchiveItems.length) % visualArchiveItems.length)
  }

  useEffect(() => {
    if (paused || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const interval = window.setInterval(() => moveFocus(1), 5600)
    return () => window.clearInterval(interval)
  }, [paused])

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

  const handlePointerDown = (event: PointerEvent<HTMLElement>) => {
    if (event.target instanceof Element && event.target.closest('button')) {
      dragStart.current = null
      return
    }
    dragStart.current = event.clientX
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  const handlePointerUp = (event: PointerEvent<HTMLElement>) => {
    if (dragStart.current === null) return
    const distance = event.clientX - dragStart.current
    dragStart.current = null
    if (Math.abs(distance) > 42) moveFocus(distance > 0 ? -1 : 1)
  }

  const handleBlur = (event: FocusEvent<HTMLElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget)) setPaused(false)
  }

  return (
    <section className="world-archive" aria-labelledby="archive-title">
      <header className="world-archive__transition">
        <span>LARKHESIA</span>
        <i aria-hidden="true" />
        <small>拉克希亚 · 视觉档案</small>
      </header>

      <div
        className={`world-archive__stage world-archive__stage--${activeItem.tone}`}
        onKeyDown={handleKeyDown}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerEnter={() => setPaused(true)}
        onPointerLeave={() => setPaused(false)}
        onFocus={() => setPaused(true)}
        onBlur={handleBlur}
        tabIndex={0}
        role="region"
        aria-roledescription="轮播图"
        aria-label="幻想场景图集"
      >
        <div className="world-archive__aura" aria-hidden="true" />
        <div className="world-archive__frames">
          {visualArchiveItems.map((item, index) => {
            const rawOffset = (index - activeIndex + visualArchiveItems.length) % visualArchiveItems.length
            const offset = rawOffset > visualArchiveItems.length / 2 ? rawOffset - visualArchiveItems.length : rawOffset
            const active = index === activeIndex

            return (
              <button
                key={item.id}
                type="button"
                className={`world-archive__frame world-archive__frame--${item.tone} ${active ? 'is-active' : ''}`}
                style={{
                  '--archive-offset': offset,
                  '--archive-x': `${offset * 38}vw`,
                  '--archive-rotate': `${offset * -9}deg`,
                } as CSSProperties}
                onClick={() => setActiveIndex(index)}
                aria-label={`查看${item.title}`}
                aria-pressed={active}
                data-magnetic={active ? '' : undefined}
              >
                <img src={item.src} alt={item.title} loading={active ? 'eager' : 'lazy'} draggable="false" />
                <span aria-hidden="true" />
              </button>
            )
          })}
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={activeItem.id}
            className="world-archive__caption"
            initial={{ opacity: 0, y: 18, filter: 'blur(8px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: -12, filter: 'blur(6px)' }}
            transition={{ duration: 0.46, ease: [0.22, 1, 0.36, 1] }}
          >
            <span>{activeItem.meta}</span>
            <h2 id="archive-title">{activeItem.title}</h2>
          </motion.div>
        </AnimatePresence>

        <div className="world-archive__counter" aria-live="polite">
          <strong>{String(activeIndex + 1).padStart(2, '0')}</strong>
          <i aria-hidden="true" />
          <span>{String(visualArchiveItems.length).padStart(2, '0')}</span>
        </div>

        <div className="world-archive__controls">
          <button type="button" onClick={() => moveFocus(-1)} aria-label="上一张" data-magnetic><ArrowLeft size={18} /></button>
          <button type="button" onClick={() => moveFocus(1)} aria-label="下一张" data-magnetic><ArrowRight size={18} /></button>
        </div>
      </div>
    </section>
  )
}
