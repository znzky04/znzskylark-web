import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowDown, ArrowUpRight, Pause, Play } from 'lucide-react'
import { projects } from '../../content/projects'
import { profile } from '../../content/profile'
import '../../styles/chromatic-flux.css'

type Project = (typeof projects)[number]
const project = (id: string) => projects.find((item) => item.id === id)!

function FluxField({ paused, reduced }: { paused: boolean; reduced: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const playback = useRef({ paused, reduced })
  const refresh = useRef<() => void>(() => {})

  useEffect(() => {
    playback.current = { paused, reduced }
    refresh.current()
  }, [paused, reduced])

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    let width = 0, height = 0, frame = 0, last = 0, phase = .6
    let visible = !document.hidden, inView = false, dirty = true
    let px = 0, py = 0, tx = 0, ty = 0

    function paint() {
      if (!ctx) return
      ctx.clearRect(0, 0, width, height)
      if (!width || !height) return
      const mobile = width < 760
      const centerX = width * (mobile ? .5 : .69) + px * width * .025
      const centerY = height * (mobile ? .46 : .45) + py * height * .035
      const radius = Math.min(width * (mobile ? .38 : .245), height * (mobile ? .29 : .31))
      const strands = mobile ? 36 : 58
      const segments = mobile ? 154 : 210
      const tilt = .5 + px * .22
      ctx.globalCompositeOperation = 'lighter'
      for (let strand = 0; strand < strands; strand++) {
        const band = strand / strands
        const tube = band * Math.PI * 2
        ctx.beginPath()
        for (let i = 0; i <= segments; i++) {
          const theta = i / segments * Math.PI * 2
          const r = radius * (1 + .12 * Math.sin(theta * 3 + phase))
          const x = Math.cos(theta) * (r + Math.cos(tube) * radius * .36)
          const y = Math.sin(theta) * (r + Math.cos(tube) * radius * .36)
          const z = Math.sin(tube + theta * 2 + phase) * radius * .31
          const projectedX = centerX + x * Math.cos(tilt) - y * .22
          const projectedY = centerY + y * .69 + z + x * .24
          if (i === 0) ctx.moveTo(projectedX, projectedY)
          else ctx.lineTo(projectedX, projectedY)
        }
        const gradient = ctx.createLinearGradient(centerX - radius, centerY - radius, centerX + radius, centerY + radius)
        if (band > .66 && band < .86) {
          gradient.addColorStop(0, '#ff4a19')
          gradient.addColorStop(.6, '#ff7a2d')
          gradient.addColorStop(1, '#451dff')
          ctx.lineWidth = 1.55
        } else {
          gradient.addColorStop(0, '#073ba3')
          gradient.addColorStop(.36, '#098aff')
          gradient.addColorStop(.72, '#31fff0')
          gradient.addColorStop(1, '#1040d2')
          ctx.lineWidth = mobile ? .8 : 1
        }
        ctx.strokeStyle = gradient
        ctx.stroke()
      }
      ctx.globalCompositeOperation = 'source-over'
    }
    function tick(time: number) {
      frame = 0
      if (!visible || !inView) return
      const animate = !playback.current.paused && !playback.current.reduced
      if (dirty || (animate && time - last >= 32)) {
        const delta = last ? Math.min(time - last, 64) : 0
        if (animate) {
          const ease = 1 - Math.exp(-delta * .006)
          px += (tx - px) * ease
          py += (ty - py) * ease
          phase += delta * .00024
        }
        paint()
        dirty = false
        last = time
      }
      if (animate) frame = requestAnimationFrame(tick)
    }
    function sync() {
      cancelAnimationFrame(frame)
      frame = 0
      last = 0
      dirty = true
      if (playback.current.reduced) { px = 0; py = 0 }
      if (visible && inView) frame = requestAnimationFrame(tick)
    }
    refresh.current = sync
    function resize() {
      if (!canvas || !ctx) return
      const box = canvas.getBoundingClientRect()
      width = box.width; height = box.height
      const dpr = Math.min(devicePixelRatio || 1, 2)
      canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      sync()
    }
    function pointer(event: PointerEvent) {
      if (!canvas || playback.current.paused || playback.current.reduced) return
      const box = canvas.getBoundingClientRect()
      tx = Math.max(-1, Math.min(1, (event.clientX - box.left) / box.width * 2 - 1))
      ty = Math.max(-1, Math.min(1, (event.clientY - box.top) / box.height * 2 - 1))
    }
    function leave() { tx = 0; ty = 0 }
    function visibility() { visible = !document.hidden; sync() }
    const resizeObserver = new ResizeObserver(resize)
    const intersection = new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; sync() })
    resizeObserver.observe(canvas)
    intersection.observe(canvas)
    canvas.addEventListener('pointermove', pointer, { passive: true })
    canvas.addEventListener('pointerdown', pointer, { passive: true })
    canvas.addEventListener('pointerleave', leave, { passive: true })
    canvas.addEventListener('pointercancel', leave, { passive: true })
    document.addEventListener('visibilitychange', visibility)
    resize()
    return () => {
      cancelAnimationFrame(frame)
      refresh.current = () => {}
      resizeObserver.disconnect(); intersection.disconnect()
      canvas.removeEventListener('pointermove', pointer)
      canvas.removeEventListener('pointerdown', pointer)
      canvas.removeEventListener('pointerleave', leave)
      canvas.removeEventListener('pointercancel', leave)
      document.removeEventListener('visibilitychange', visibility)
    }
  }, [])
  return <canvas ref={canvasRef} className="flux-field" aria-hidden="true" />
}

function ProjectCopy({ item }: { item: Project }) {
  return (
    <div className="flux-project-copy">
      <p>{item.summary}</p>
      <p className="flux-result">{item.highlight}</p>
      {'evidenceNote' in item && <small className="flux-evidence">{item.evidenceNote}</small>}
      {'sourceUrl' in item && <a className="flux-text-link" href={item.sourceUrl} target="_blank" rel="noreferrer">查看项目代码 <ArrowUpRight size={18} /></a>}
    </div>
  )
}

function VoiceGraphic() {
  return (
    <svg className="flux-voice-graphic" viewBox="0 0 560 160" fill="none" aria-hidden="true">
      {Array.from({ length: 40 }, (_, i) => {
        const top = 80 - (14 + Math.abs(Math.sin(i * .43)) * 47) * Math.sin((i + 1) / 41 * Math.PI)
        return <path key={i} d={`M ${8 + i * 14} ${top} V ${160 - top}`} />
      })}
    </svg>
  )
}

export function FluxPage() {
  const [paused, setPaused] = useState(false)
  const [reduced, setReduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setReduced(media.matches)
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])
  const comfy = project('comfyui-agent-studio')
  const trace = project('gametrace-ai')
  const avatar = project('avatar-motion')
  const audio = project('expert-audio')
  const separation = project('source-separation')
  const game = project('game-jam')

  return (
    <main className="flux-page" data-still={paused || reduced}>
      <section className="flux-hero" aria-labelledby="flux-title">
        <FluxField paused={paused} reduced={reduced} />
        <div className="flux-hero-copy">
          <h1 id="flux-title" lang="en">ENZE<br /><span>ZHOU</span><b>.</b></h1>
          <p className="flux-identity">周恩泽 <span>AI 应用 / 声音 / 交互</span></p>
        </div>
        <div className="flux-hero-bottom">
          <p>在杜克大学学习 ECE。<br />把 AI、声音与游戏，接入真实的体验。</p>
          <a className="flux-enter" href="#lab-work">进入作品 <ArrowDown size={22} /></a>
        </div>
        <div className="flux-field-control">
          <span>{reduced ? '静态光场' : paused ? '光场已暂停' : '移动 / 轻触，让光场偏转'}</span>
          <button type="button" onClick={() => setPaused(value => !value)} disabled={reduced} aria-pressed={paused || reduced} aria-label={reduced ? '光场已根据系统偏好静止' : paused ? '继续视觉动效' : '暂停视觉动效'}>{paused || reduced ? <Play size={15} /> : <Pause size={15} />}{reduced ? '静态' : paused ? '继续' : '暂停'}</button>
        </div>
      </section>

      <section className="flux-work" id="lab-work" aria-labelledby="flux-work-title">
        <div className="flux-work-heading"><h2 id="flux-work-title">让想法<br /><span>发生。</span></h2><p>从工程系统到声音实验，<br />六个可以继续追问的作品。</p></div>
        <article className="flux-comfy">
          <div className="flux-comfy-title"><h3>Cel<br />Frame</h3><p>{comfy.purpose}</p></div>
          <div className="flux-comfy-description"><p>从工作流到每张试稿都能回看参数，方便比较不同画法。</p><p className="flux-result">{comfy.highlight}</p><small className="flux-evidence">{'evidenceNote' in comfy ? comfy.evidenceNote : ''}</small><Link className="flux-case-link" to="/projects/comfyui-agent-studio">走进工程案例 <ArrowUpRight size={24} /></Link></div>
          <div className="flux-pipeline" aria-label="共享工作流处理路径"><span>Agent / CLI / Web</span><i aria-hidden="true" /><strong>统一工作流</strong><i aria-hidden="true" /><span>图像 + 参数 + 任务记录</span></div>
        </article>

        <div className="flux-engineering-pair">
          <article className="flux-trace">
            <div className="flux-trace-visual" aria-hidden="true"><span /><span /><span /><span /><b>TRACE</b></div>
            <h3>{trace.title}</h3><ProjectCopy item={trace} />
          </article>
          <article className="flux-avatar">
            <div className="flux-viseme" aria-hidden="true"><span /><span /><span /></div>
            <h3>让角色<br />回应声音。</h3><p className="flux-project-name">{avatar.title}</p><ProjectCopy item={avatar} />
          </article>
        </div>

        <section className="flux-sound" aria-labelledby="flux-sound-title">
          <div className="flux-sound-title"><h2 id="flux-sound-title" lang="en">SOUND<br /><span>IN / OUT</span></h2><VoiceGraphic /></div>
          <div className="flux-sound-pair">
            <article><h3>{audio.title}</h3><ProjectCopy item={audio} /></article>
            <article><h3>{separation.title}</h3><ProjectCopy item={separation} /></article>
          </div>
        </section>

        <article className="flux-game">
          <div className="flux-game-shape" aria-hidden="true"><span /><span /><span /><span /></div>
          <div className="flux-game-title"><h3 lang="en">PERSONA<br />STORM</h3><p>Game Jam</p></div>
          <div className="flux-game-copy"><ProjectCopy item={game} /></div>
        </article>
      </section>

      <section className="flux-about" id="lab-about" aria-labelledby="flux-about-title">
        <h2 id="flux-about-title">兴趣很广。<br /><span>作品要具体。</span></h2>
        <div className="flux-about-content"><p>{profile.intro}</p><dl><div><dt>2026 — 2028</dt><dd>{profile.school}<span>{profile.major} · {profile.graduation}</span></dd></div><div><dt>2022 — 2026</dt><dd>西交利物浦大学<span>信息与计算科学</span></dd></div></dl><p className="flux-internship">2025.06 — 08 · 苏州百智通，LLM 应用助理工程师。参与 Dify 教育视频工作流与 MCP 工具编排。</p><Link className="flux-text-link" to="/notes">阅读学习与日常记录 <ArrowUpRight size={18} /></Link></div>
      </section>
    </main>
  )
}
