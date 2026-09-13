import { useRef } from 'react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { ArrowDownRight, Sparkles } from 'lucide-react'
import { projects } from '../../../content/projects'

gsap.registerPlugin(useGSAP, ScrollTrigger)

const projectVisuals = {
  'avatar-motion': '/images/larkhesia/archive-greenhouse-anime-v2.webp',
  'expert-audio': '/images/larkhesia/archive-resonance-poster-v2.webp',
  'game-jam': '/images/larkhesia/archive-city-anime-v2.webp',
  'source-separation': '/images/larkhesia/archive-moon-watercolor-v2.webp',
} as const

export function ProjectDeck() {
  const sectionRef = useRef<HTMLElement | null>(null)
  const trackRef = useRef<HTMLDivElement | null>(null)

  useGSAP(() => {
    const section = sectionRef.current
    const track = trackRef.current
    if (!section || !track) return

    const media = gsap.matchMedia()
    media.add('(min-width: 900px) and (prefers-reduced-motion: no-preference)', () => {
      const distance = () => Math.max(0, track.scrollWidth - window.innerWidth)
      const movement = gsap.to(track, {
        x: () => -distance(),
        ease: 'none',
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: () => `+=${distance() * 1.08}`,
          scrub: 0.85,
          pin: true,
          anticipatePin: 1,
          invalidateOnRefresh: true,
        },
      })
      return () => movement.kill()
    })

    return () => media.revert()
  }, { scope: sectionRef })

  return (
    <section ref={sectionRef} id="projects" className="project-cinema" aria-labelledby="project-title">
      <header className="project-cinema__heading">
        <span>SELECTED WORKS · 01—04</span>
        <h2 id="project-title">项目章节</h2>
        <ArrowDownRight aria-hidden="true" />
      </header>

      <div ref={trackRef} className="project-cinema__track">
        {projects.map((project, index) => {
          const Icon = project.icon
          return (
            <article key={project.id} className={`project-film project-film--${index + 1}`}>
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

        <article className="project-film project-film--future" aria-label="未来项目位置">
          <div className="project-film__future-orbit" aria-hidden="true"><span /><span /><span /></div>
          <div className="project-film__content">
            <div className="project-film__icon"><Sparkles size={24} aria-hidden="true" /></div>
            <h3>下一段航迹</h3>
            <p>未来项目将从这里继续生长。</p>
            <strong>NEXT SIGNAL · OPEN</strong>
          </div>
        </article>
      </div>
    </section>
  )
}
