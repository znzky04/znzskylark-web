import { useEffect, useRef, useState } from 'react'
import { ArrowDown, Pause, Play } from 'lucide-react'
import '../../styles/signal-opening.css'

function LineSculpture({ paused, reducedMotion }: { paused: boolean; reducedMotion: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const playback = useRef({ paused, reducedMotion })
  const synchronizeRef = useRef<() => void>(() => {})

  useEffect(() => {
    playback.current = { paused, reducedMotion }
    synchronizeRef.current()
  }, [paused, reducedMotion])

  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')
    if (!canvas || !context) return

    let width = 0
    let height = 0
    let frame = 0
    let lastPaint = 0
    let phase = 0.82
    let inView = false
    let visible = !document.hidden
    let dirty = true
    let pointerX = 0
    let pointerY = 0
    let targetX = 0
    let targetY = 0
    let touchImpulse = 0

    const paint = () => {
      context.clearRect(0, 0, width, height)
      if (!width || !height) return

      const compact = width < 600
      const strands = compact ? 43 : 65
      const points = compact ? 144 : 196
      const orbit = phase + pointerX * 0.8 + touchImpulse
      const centerX = width * (0.5 + pointerX * 0.025)
      const centerY = height * (0.5 + pointerY * 0.025)
      const radiusX = width * (compact ? 0.43 : 0.41)
      const radiusY = height * 0.235
      const tilt = -0.07 + pointerY * 0.08

      // Each strand is a closed curve. Together they form a moving, folded shell.
      for (let strand = 0; strand < strands; strand += 1) {
        const progression = strand / (strands - 1)
        const rotation = progression * Math.PI * 2
        const diameter = 0.81 + 0.19 * Math.cos(rotation)
        const accent = progression > 0.71 && progression < 0.81

        context.beginPath()
        for (let point = 0; point <= points; point += 1) {
          const theta = (point / points) * Math.PI * 2
          const wave = Math.sin(theta * 3 + orbit + rotation)
          const x = Math.cos(theta) * radiusX * diameter
            + Math.sin(theta * 2 + orbit) * width * 0.031
          const y = Math.sin(theta) * radiusY * diameter
            + Math.cos(rotation) * height * 0.095
            + wave * height * (0.13 + pointerY * 0.025)
          const projectedX = centerX + x
          const projectedY = centerY + y + x * tilt * (height / width)
          if (point === 0) context.moveTo(projectedX, projectedY)
          else context.lineTo(projectedX, projectedY)
        }
        context.closePath()
        context.strokeStyle = accent ? '#f35336' : '#171b16'
        context.lineWidth = accent ? (compact ? 1.5 : 1.7) : (compact ? 0.75 : 0.85)
        context.stroke()
      }
    }

    const tick = (time: number) => {
      frame = 0
      if (!visible || !inView) return
      const animate = !playback.current.paused && !playback.current.reducedMotion
      if (dirty || (animate && time - lastPaint >= 32)) {
        const delta = lastPaint ? Math.min(time - lastPaint, 64) : 0
        if (animate) {
          const easing = 1 - Math.exp(-delta * 0.007)
          pointerX += (targetX - pointerX) * easing
          pointerY += (targetY - pointerY) * easing
          touchImpulse *= Math.exp(-delta * 0.0016)
          phase += delta * 0.00017
        }
        paint()
        dirty = false
        lastPaint = time
      }
      if (animate) frame = requestAnimationFrame(tick)
    }

    const invalidate = () => {
      dirty = true
      if (visible && inView && !frame) frame = requestAnimationFrame(tick)
    }

    const synchronize = () => {
      cancelAnimationFrame(frame)
      frame = 0
      lastPaint = 0
      if (playback.current.reducedMotion) {
        pointerX = 0
        pointerY = 0
        touchImpulse = 0
      }
      invalidate()
    }
    synchronizeRef.current = synchronize

    const resize = () => {
      const bounds = canvas.getBoundingClientRect()
      width = bounds.width
      height = bounds.height
      const ratio = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.round(width * ratio)
      canvas.height = Math.round(height * ratio)
      context.setTransform(ratio, 0, 0, ratio, 0, 0)
      invalidate()
    }

    const move = (event: PointerEvent) => {
      if (playback.current.paused || playback.current.reducedMotion) return
      const bounds = canvas.getBoundingClientRect()
      if (!bounds.width || !bounds.height) return
      targetX = Math.max(-1, Math.min(1, ((event.clientX - bounds.left) / bounds.width - 0.5) * 2))
      targetY = Math.max(-1, Math.min(1, ((event.clientY - bounds.top) / bounds.height - 0.5) * 2))
    }
    const touch = (event: PointerEvent) => {
      move(event)
      if (event.pointerType !== 'mouse' && !playback.current.paused && !playback.current.reducedMotion) {
        touchImpulse = 0.85
      }
    }
    const leave = () => { targetX = 0; targetY = 0 }
    const release = (event: PointerEvent) => { if (event.pointerType !== 'mouse') leave() }
    const visibility = () => { visible = !document.hidden; synchronize() }
    const resizeObserver = new ResizeObserver(resize)
    const intersectionObserver = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting
      synchronize()
    })

    resizeObserver.observe(canvas)
    intersectionObserver.observe(canvas)
    canvas.addEventListener('pointermove', move, { passive: true })
    canvas.addEventListener('pointerdown', touch, { passive: true })
    canvas.addEventListener('pointerup', release, { passive: true })
    canvas.addEventListener('pointercancel', leave, { passive: true })
    canvas.addEventListener('pointerleave', leave, { passive: true })
    document.addEventListener('visibilitychange', visibility)
    resize()

    return () => {
      cancelAnimationFrame(frame)
      synchronizeRef.current = () => {}
      resizeObserver.disconnect()
      intersectionObserver.disconnect()
      canvas.removeEventListener('pointermove', move)
      canvas.removeEventListener('pointerdown', touch)
      canvas.removeEventListener('pointerup', release)
      canvas.removeEventListener('pointercancel', leave)
      canvas.removeEventListener('pointerleave', leave)
      document.removeEventListener('visibilitychange', visibility)
    }
  }, [])

  return <canvas className="opening-canvas" ref={canvasRef} aria-hidden="true" />
}

export function SignalOpening() {
  const [paused, setPaused] = useState(false)
  const [reducedMotion, setReducedMotion] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setReducedMotion(preference.matches)
    preference.addEventListener('change', update)
    return () => preference.removeEventListener('change', update)
  }, [])

  return (
    <section className="sig-opening-new" id="hero" aria-labelledby="opening-title">
      <div className="opening-identity">
        <p><span className="opening-name">周恩泽</span><span className="opening-handle" lang="en">ZNZSKYLARK</span></p>
        <p className="opening-interests">AI 应用 <span aria-hidden="true">/</span> 声音 <span aria-hidden="true">/</span> 交互</p>
      </div>

      <h1 className="opening-title" id="opening-title" lang="en"><span>ENZE</span><span>ZHOU<span className="opening-period">.</span></span></h1>

      <figure className="opening-artwork">
        <LineSculpture paused={paused} reducedMotion={reducedMotion} />
        <figcaption className="opening-art-caption">
          <div className="opening-art-description"><span className="opening-art-mark" aria-hidden="true">✳</span><span>线条之间<span className="opening-art-hint">{reducedMotion ? '静态程序绘图' : paused ? '动态已暂停' : <><span className="opening-pointer-hint">移动指针，线条跟随</span><span className="opening-touch-hint">轻触图形，线条回应</span></>}</span></span></div>
          <button className="opening-pause" type="button" onClick={() => setPaused((value) => !value)} disabled={reducedMotion} aria-pressed={paused || reducedMotion} aria-label={reducedMotion ? '已根据系统偏好静态展示' : paused ? '继续开场动画' : '暂停开场动画'}>
            {paused || reducedMotion ? <Play size={15} aria-hidden="true" /> : <Pause size={15} aria-hidden="true" />}
            <span>{reducedMotion ? '静态展示' : paused ? '继续动态' : '暂停动态'}</span>
          </button>
        </figcaption>
      </figure>

      <div className="opening-introduction">
        <p>在杜克大学读 ECE 硕士。<br /><span>把 AI 的想法做成应用，也探索声音与游戏。</span></p>
        <a className="opening-project-link" href="#projects"><span>进入我的作品</span><ArrowDown size={24} aria-hidden="true" /></a>
      </div>
    </section>
  )
}
