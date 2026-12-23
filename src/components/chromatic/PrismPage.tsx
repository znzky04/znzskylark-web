import { useCallback, useEffect, useRef, useState } from 'react'
import type { CSSProperties, KeyboardEvent, PointerEvent } from 'react'
import { Link } from 'react-router-dom'
import { ArrowDown, ArrowRight, ArrowUpRight, Move, Pause, Play, Rotate3D } from 'lucide-react'
import { profile } from '../../content/profile'
import { projects } from '../../content/projects'
import '../../styles/chromatic-prism.css'

type Project = (typeof projects)[number]

function ProjectCopy({ project }: { project: Project }) {
  return (
    <div className="prism-project-copy">
      <h3>{project.title}</h3>
      <p className="prism-project-summary">{project.summary}</p>
      {project.id === 'comfyui-agent-studio' && <p className="prism-project-contribution">从工作流到每张试稿都能回看参数，方便比较不同画法。</p>}
      <p className="prism-project-result">{project.highlight}</p>
      {'evidenceNote' in project && <p className="prism-project-evidence">{project.evidenceNote}</p>}
      {'detailPath' in project && <Link className="prism-project-link" to={project.detailPath}>进入工程案例 <ArrowUpRight size={19} /></Link>}
      {'sourceUrl' in project && <a className="prism-project-link" href={project.sourceUrl} target="_blank" rel="noreferrer">查看项目代码 <ArrowUpRight size={19} /></a>}
    </div>
  )
}

function ChromeRing({ className = '' }: { className?: string }) {
  return <div className={'prism-chrome-ring ' + className}><i /><i /><i /><i /></div>
}

function PrismSculpture() {
  const stageRef = useRef<HTMLDivElement>(null)
  const rigRef = useRef<HTMLDivElement>(null)
  const phaseRef = useRef(0)
  const targetRef = useRef({ x: 0, y: 0 })
  const [paused, setPaused] = useState(false)
  const [reduced, setReduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)

  const paint = useCallback(() => {
    const rig = rigRef.current
    if (!rig) return
    const phase = phaseRef.current
    const x = -16 + targetRef.current.y * 15 + Math.sin(phase / 2600) * 6
    const y = 28 + targetRef.current.x * 28 + Math.sin(phase / 3600) * 18
    rig.style.transform = `rotateX(${x}deg) rotateY(${y}deg) rotateZ(-12deg)`
  }, [])

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setReduced(media.matches)
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])

  useEffect(() => {
    const stage = stageRef.current
    if (!stage) return
    let frame = 0
    let previous = 0
    let intersecting = false
    paint()
    const tick = (now: number) => {
      phaseRef.current += previous ? Math.min(now - previous, 50) : 0
      previous = now
      paint()
      frame = window.requestAnimationFrame(tick)
    }
    const reconcile = () => {
      window.cancelAnimationFrame(frame)
      frame = 0
      previous = 0
      if (intersecting && !document.hidden && !paused && !reduced) frame = window.requestAnimationFrame(tick)
    }
    const observer = new IntersectionObserver(([entry]) => {
      intersecting = entry.isIntersecting
      reconcile()
    }, { threshold: 0.05 })
    observer.observe(stage)
    document.addEventListener('visibilitychange', reconcile)
    return () => {
      observer.disconnect()
      document.removeEventListener('visibilitychange', reconcile)
      window.cancelAnimationFrame(frame)
    }
  }, [paint, paused, reduced])

  function point(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType === 'touch' || reduced) return
    const rect = event.currentTarget.getBoundingClientRect()
    targetRef.current = { x: ((event.clientX - rect.left) / rect.width - .5) * 2, y: ((event.clientY - rect.top) / rect.height - .5) * 2 }
    paint()
  }

  function rotate() {
    targetRef.current = { x: targetRef.current.x >= 1 ? -1 : targetRef.current.x + .5, y: 0 }
    paint()
  }

  function key(event: KeyboardEvent<HTMLDivElement>) {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home'].includes(event.key)) return
    event.preventDefault()
    const direction = targetRef.current
    if (event.key === 'Home') targetRef.current = { x: 0, y: 0 }
    else if (event.key === 'ArrowLeft') direction.x = Math.max(-2, direction.x - .25)
    else if (event.key === 'ArrowRight') direction.x = Math.min(2, direction.x + .25)
    else if (event.key === 'ArrowUp') direction.y = Math.max(-2, direction.y - .25)
    else direction.y = Math.min(2, direction.y + .25)
    paint()
  }

  return (
    <div className="prism-installation">
      <div className="prism-stage" ref={stageRef} tabIndex={0} role="group" aria-label="交互棱镜：移动指针或使用方向键旋转，Home 键复位" onPointerMove={point} onPointerLeave={() => { targetRef.current = { x: 0, y: 0 }; paint() }} onKeyDown={key}>
        <div className="prism-portal" aria-hidden="true" />
        <div className="prism-floor-light" aria-hidden="true" />
        <div className="prism-rig" ref={rigRef} aria-hidden="true">
          <ChromeRing className="prism-ring-front" />
          <ChromeRing className="prism-ring-cross" />
          <ChromeRing className="prism-ring-flat" />
          <div className="prism-core"><i /><i /><i /><i /><i /><i /></div>
        </div>
        <span className="prism-stage-note" aria-hidden="true"><Move size={13} />移动，换一个角度。</span>
      </div>
      <div className="prism-stage-controls">
        <button type="button" onClick={rotate}><Rotate3D size={16} />旋转棱镜</button>
        <button type="button" disabled={reduced} aria-pressed={paused || reduced} onClick={() => setPaused((value) => !value)}>{paused || reduced ? <Play size={15} /> : <Pause size={15} />}{reduced ? '已减少动态' : paused ? '继续动态' : '暂停动态'}</button>
      </div>
    </div>
  )
}

export function PrismPage() {
  const trace = projects.find((project) => project.id === 'gametrace-ai')!
  const studio = projects.find((project) => project.id === 'comfyui-agent-studio')!
  const motion = projects.find((project) => project.id === 'avatar-motion')!
  const dialogue = projects.find((project) => project.id === 'expert-audio')!
  const separation = projects.find((project) => project.id === 'source-separation')!
  const game = projects.find((project) => project.id === 'game-jam')!

  return (
    <main className="prism-page">
      <section className="prism-hero" aria-labelledby="prism-title">
        <div className="prism-hero-copy">
          <h1 id="prism-title" lang="en">Ideas.<br />In another<br /><span>dimension.</span></h1>
          <p>我是周恩泽。<br />在 AI、声音与游戏之间，<br />把想法变成能运行、能体验的作品。</p>
          <a href="#lab-work" className="prism-enter">进入作品展区 <ArrowDown size={21} /></a>
        </div>
        <PrismSculpture />
        <p className="prism-hero-footnote"><span>AI APPLICATIONS</span><span>SOUND & INTERACTION</span><span>周恩泽 · PERSONAL WORK</span></p>
      </section>

      <section className="prism-exhibition" id="lab-work" aria-labelledby="prism-work-title">
        <header className="prism-exhibition-heading">
          <h2 id="prism-work-title">一个想法，<br /><span>不止一种形态。</span></h2>
          <p>六个项目，从工程工具到交互体验。<br />过程、结果，以及每项结果的边界。</p>
        </header>

        <div className="prism-exhibits">
          <article className="prism-project prism-project--trace" data-project-id={trace.id}>
            <div className="prism-trace-object" aria-hidden="true"><div /><div /><div /><span>TRACE<br />THE SIGNAL</span></div>
            <ProjectCopy project={trace} />
          </article>

          <article className="prism-project prism-project--studio" data-project-id={studio.id}>
            <div className="prism-studio-object" aria-hidden="true"><i /><i /><i /><i /><ArrowRight size={68} strokeWidth={1} /></div>
            <ProjectCopy project={studio} />
          </article>

          <article className="prism-project prism-project--motion" data-project-id={motion.id}>
            <div className="prism-motion-object" aria-hidden="true">
              <span>VOICE<br />BECOMES<br /><em>MOTION.</em></span>
              <div className="prism-motion-forms">{Array.from({ length: 9 }, (_, i) => <i key={i} style={{ '--form-index': i } as CSSProperties} />)}</div>
            </div>
            <ProjectCopy project={motion} />
          </article>

          <article className="prism-project prism-project--dialogue" data-project-id={dialogue.id}>
            <div className="prism-dialogue-object" aria-hidden="true"><i /><i /><i /><span>MANY<br />VOICES.</span></div>
            <ProjectCopy project={dialogue} />
          </article>

          <article className="prism-project prism-project--separation" data-project-id={separation.id}>
            <ProjectCopy project={separation} />
            <div className="prism-separation-object" aria-hidden="true"><i /><i /><i /><i /><i /><i /><i /><i /></div>
          </article>

          <article className="prism-project prism-project--game" data-project-id={game.id}>
            <div className="prism-game-object" aria-hidden="true"><i /><i /><i /><span>PLAY<br />IS A<br />PROCESS.</span></div>
            <ProjectCopy project={game} />
          </article>
        </div>
      </section>

      <section className="prism-about" id="lab-about" aria-labelledby="prism-about-title">
        <div className="prism-about-name"><h2 id="prism-about-title">周恩泽<span lang="en">ENZE<br />ZHOU.</span></h2><p>{profile.intro}</p></div>
        <div className="prism-about-record">
          <h3>学习与实践</h3>
          <dl>
            <div><dt>2026 — 2028</dt><dd><strong>{profile.school}</strong><span>{profile.major}</span><small>{profile.graduation}</small></dd></div>
            <div><dt>2022 — 2026</dt><dd><strong>西交利物浦大学</strong><span>信息与计算科学 · 本科</span></dd></div>
            <div><dt>2025.06 — 08</dt><dd><strong>苏州百智通</strong><span>LLM 应用助理工程师</span><p>参与 Dify 教育视频工作流和 MCP 工具编排，将字幕片段与结构化笔记、课程知识点关联。</p></dd></div>
          </dl>
          <Link className="prism-about-notes" to="/notes">项目之外，也记下一些日常。<span>阅读记录 <ArrowUpRight size={21} /></span></Link>
        </div>
      </section>
    </main>
  )
}
