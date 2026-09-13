import { useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react'
import { ArrowLeft, ArrowRight, Sparkles } from 'lucide-react'
import { projects } from '../../../content/projects'

const projectVisuals = {
  'avatar-motion': '/images/larkhesia/archive-greenhouse-anime-v2.webp',
  'expert-audio': '/images/larkhesia/archive-resonance-poster-v2.webp',
  'game-jam': '/images/larkhesia/archive-city-anime-v2.webp',
  'source-separation': '/images/larkhesia/archive-moon-watercolor-v2.webp',
} as const

export function ProjectDeck() {
  const [activeIndex, setActiveIndex] = useState(0)
  const pointerStartRef = useRef<number | null>(null)
  const slideCount = projects.length + 1

  const moveTo = (index: number) => {
    setActiveIndex(Math.min(Math.max(index, 0), slideCount - 1))
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault()
      moveTo(activeIndex - 1)
    }
    if (event.key === 'ArrowRight') {
      event.preventDefault()
      moveTo(activeIndex + 1)
    }
  }

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return
    pointerStartRef.current = event.clientX
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  const handlePointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const start = pointerStartRef.current
    pointerStartRef.current = null
    if (start === null) return

    const distance = event.clientX - start
    if (Math.abs(distance) < 48) return
    moveTo(activeIndex + (distance < 0 ? 1 : -1))
  }

  return (
    <section id="projects" className="project-cinema" aria-labelledby="project-title">
      <header className="project-cinema__heading">
        <span>SELECTED WORKS · 01 / 04</span>
        <h2 id="project-title">项目章节</h2>
      </header>

      <div
        className="project-cinema__viewport"
        tabIndex={0}
        onKeyDown={handleKeyDown}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerCancel={() => { pointerStartRef.current = null }}
        aria-label="项目展映台，可使用左右方向键切换"
      >
        <div
          className="project-cinema__track"
          style={{ '--project-offset': `${activeIndex * -100}%` } as CSSProperties}
        >
          {projects.map((project, index) => {
            const Icon = project.icon
            return (
              <article
                key={project.id}
                className={`project-film project-film--${index + 1}`}
                aria-hidden={activeIndex !== index}
              >
                <div className="project-film__image" aria-hidden="true">
                  <img src={projectVisuals[project.id]} alt="" loading="lazy" />
                </div>
                <div className="project-film__wash" aria-hidden="true" />
                <div className="project-film__index" aria-hidden="true">0{index + 1}</div>

                <div className="project-film__content">
                  <div className="project-film__icon"><Icon size={24} aria-hidden="true" /></div>
                  <h3>{project.title}</h3>
                  <p>{project.summary}</p>
                  <strong>{project.highlight}</strong>
                  <ul aria-label="使用技术">
                    {project.keywords.map((keyword) => <li key={keyword}>{keyword}</li>)}
                  </ul>
                </div>
              </article>
            )
          })}

          <article
            className="project-film project-film--future"
            aria-label="未来项目位置"
            aria-hidden={activeIndex !== projects.length}
          >
            <div className="project-film__future-orbit" aria-hidden="true"><span /><span /><span /></div>
            <div className="project-film__content">
              <div className="project-film__icon"><Sparkles size={24} aria-hidden="true" /></div>
              <h3>下一段航迹</h3>
              <p>未来项目将从这里继续生长。</p>
              <strong>NEXT SIGNAL · OPEN</strong>
            </div>
          </article>
        </div>
      </div>

      <nav className="project-cinema__navigation" aria-label="切换项目章节">
        <div className="project-cinema__arrows">
          <button type="button" onClick={() => moveTo(activeIndex - 1)} disabled={activeIndex === 0} aria-label="上一章">
            <ArrowLeft size={18} aria-hidden="true" />
            <span>上一章</span>
          </button>
          <button type="button" onClick={() => moveTo(activeIndex + 1)} disabled={activeIndex === slideCount - 1} aria-label="下一章">
            <span>下一章</span>
            <ArrowRight size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="project-cinema__steps" aria-label="项目索引">
          {Array.from({ length: slideCount }, (_, index) => (
            <button
              key={index}
              type="button"
              className={activeIndex === index ? 'is-active' : ''}
              aria-pressed={activeIndex === index}
              aria-label={index < projects.length ? `查看项目 ${index + 1}` : '查看未来项目位置'}
              onClick={() => moveTo(index)}
            >
              {String(index + 1).padStart(2, '0')}
            </button>
          ))}
        </div>

        <output className="project-cinema__position" aria-live="polite">
          {String(activeIndex + 1).padStart(2, '0')} / {String(slideCount).padStart(2, '0')}
        </output>
      </nav>
    </section>
  )
}
