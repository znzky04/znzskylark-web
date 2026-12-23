import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { ArrowDown, ArrowDownRight, Pause, Play } from 'lucide-react'
import { drawIris } from './drawIris'
import { createIrisWebGL } from './irisWebGL'
import '../../styles/synthesis-opening.css'

const motionQuery = '(prefers-reduced-motion: reduce)'
function subscribeMotion(notify: () => void) {
  const query = window.matchMedia(motionQuery)
  query.addEventListener('change', notify)
  return () => query.removeEventListener('change', notify)
}

type MotionSettings = { compact: boolean; paused: boolean; reduced: boolean }

function OpticalIris(settings: MotionSettings) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [software, setSoftware] = useState(false)
  const settingsRef = useRef(settings)
  const pose = useRef({ phase: .38, fold: 1, tilt: { x: 0, y: 0 } })
  const refresh = useRef<() => void>(() => {})
  const { compact, paused, reduced } = settings

  useEffect(() => {
    settingsRef.current = { compact, paused, reduced }
    refresh.current()
  }, [compact, paused, reduced])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const gl = software ? null : canvas.getContext('webgl2', { alpha: true, antialias: true, depth: true, stencil: false })
    const gpu = gl && createIrisWebGL(gl)
    // A canvas is bound to its first context type. Replace it if the driver
    // acquired WebGL but could not supply a multisampled drawing buffer.
    if (gl && !gpu) {
      setSoftware(true)
      return
    }
    const ctx = gpu ? null : canvas.getContext('2d', { alpha: true })
    if (!gpu && !ctx) return
    const maxSide = gl ? gl.getParameter(gl.MAX_RENDERBUFFER_SIZE) as number : 4096
    canvas.dataset.renderer = gpu ? 'webgl2' : 'canvas2d'
    function lost(event: Event) {
      event.preventDefault()
      setSoftware(true)
    }
    let width = 0, height = 0, frame = 0, last = 0
    let { phase, fold } = pose.current
    let visible = false, redraw = true
    const target = { x: 0, y: 0 }
    const tilt = pose.current.tilt

    function tick(now: number) {
      frame = 0
      if (!visible || document.hidden || width === 0 || height === 0) return
      const { compact, paused, reduced } = settingsRef.current
      const moving = !paused && !reduced
      const elapsed = last ? now - last : 0
      if (redraw || (moving && elapsed >= 32)) {
        const dt = Math.min(elapsed, 66)
        const ease = 1 - Math.exp(-dt * 0.0065)
        if (moving) {
          phase += dt * 0.00048
          fold += (Number(compact) - fold) * (1 - Math.exp(-dt * 0.0032))
          tilt.x += (target.x - tilt.x) * ease
          tilt.y += (target.y - tilt.y) * ease
        } else if (reduced || compact !== lastCompact) {
          fold = Number(compact)
        }
        if (reduced) { tilt.x = 0; tilt.y = 0 }
        lastCompact = compact
        if (gpu) gpu.draw(width, height, phase, fold, tilt)
        else if (ctx) drawIris(ctx, width, height, phase, fold, tilt)
        redraw = false
        last = now
      }
      if (moving) frame = requestAnimationFrame(tick)
    }
    let lastCompact = settingsRef.current.compact
    function sync() {
      cancelAnimationFrame(frame)
      last = 0
      redraw = true
      if (visible && !document.hidden) frame = requestAnimationFrame(tick)
    }
    function resize() {
      if (!canvas) return
      const rect = canvas.getBoundingClientRect()
      width = rect.width
      height = rect.height
      const dpr = Math.min(window.devicePixelRatio || 1, maxSide / Math.max(1, width, height))
      const pixelWidth = Math.round(width * dpr), pixelHeight = Math.round(height * dpr)
      if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
        canvas.width = pixelWidth
        canvas.height = pixelHeight
      }
      ctx?.setTransform(dpr, 0, 0, dpr, 0, 0)
      sync()
    }
    function aim(event: PointerEvent) {
      if (!canvas || settingsRef.current.paused || settingsRef.current.reduced) return
      const rect = canvas.getBoundingClientRect()
      target.x = Math.max(-1, Math.min(1, ((event.clientX - rect.left) / width - 0.5) * 2))
      target.y = Math.max(-1, Math.min(1, ((event.clientY - rect.top) / height - 0.5) * 2))
    }
    function release() { target.x = 0; target.y = 0 }
    const size = new ResizeObserver(resize)
    const view = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync() })
    let density = window.matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`)
    function densityChanged() {
      density.removeEventListener('change', densityChanged)
      density = window.matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`)
      density.addEventListener('change', densityChanged)
      resize()
    }
    density.addEventListener('change', densityChanged)
    canvas.addEventListener('webglcontextlost', lost)
    refresh.current = sync
    size.observe(canvas)
    view.observe(canvas)
    canvas.addEventListener('pointermove', aim, { passive: true })
    canvas.addEventListener('pointerdown', aim, { passive: true })
    canvas.addEventListener('pointerleave', release)
    canvas.addEventListener('pointercancel', release)
    document.addEventListener('visibilitychange', sync)
    return () => {
      refresh.current = () => {}
      cancelAnimationFrame(frame)
      density.removeEventListener('change', densityChanged)
      canvas.removeEventListener('webglcontextlost', lost)
      pose.current = { phase, fold, tilt }
      gpu?.dispose()
      if (gl) queueMicrotask(() => {
        if (!canvas.isConnected && !gl.isContextLost()) gl.getExtension('WEBGL_lose_context')?.loseContext()
      })
      size.disconnect()
      view.disconnect()
      canvas.removeEventListener('pointermove', aim)
      canvas.removeEventListener('pointerdown', aim)
      canvas.removeEventListener('pointerleave', release)
      canvas.removeEventListener('pointercancel', release)
      document.removeEventListener('visibilitychange', sync)
    }
  }, [software])

  return <canvas key={software ? 'software' : 'preferred'} className="syo-iris" ref={canvasRef} aria-hidden="true" />
}

export function SynthesisOpening() {
  const [compact, setCompact] = useState(false)
  const [paused, setPaused] = useState(false)
  const reduced = useSyncExternalStore(subscribeMotion, () => window.matchMedia(motionQuery).matches, () => true)
  return <section className="syo" aria-labelledby="syo-name">
    <div className="syo-poster">
      <OpticalIris compact={compact} paused={paused} reduced={reduced} />
      <div className="syo-intro">
        <p className="syo-byline"><i aria-hidden="true" />周恩泽<span lang="en">Personal portfolio</span></p>
        <h1 id="syo-name" aria-label="周恩泽 · Enze Zhou">
          <span>ENZE</span><span>ZHOU</span>
        </h1>
      </div>
      <div className="syo-bottom">
        <div className="syo-copy">
          <p>我在杜克大学读电子与计算机工程。<br />这里收着我的 AI 应用、声音实验和交互作品。</p>
          <div className="syo-links">
            <a href="#synthesis-explore">开始探索<ArrowDownRight size={19} aria-hidden="true" /></a>
            <a href="#world-work">直达作品<ArrowDown size={15} aria-hidden="true" /></a>
          </div>
        </div>
        <div className="syo-instrument" role="group" aria-label="光环控制">
          <p>{reduced ? '光环形态 · 静态' : paused ? '光环动画已暂停' : <><span className="syo-mouse-hint">移动指针，转动光环</span><span className="syo-touch-hint">滑动光环，改变视角</span></>}</p>
          <div>
            <button type="button" aria-pressed={!compact} onClick={() => setCompact(false)}>舒展</button>
            <button type="button" aria-pressed={compact} onClick={() => setCompact(true)}>收拢</button>
            {!reduced && <button type="button" className="syo-pause" aria-label={paused ? '继续光环动画' : '暂停光环动画'} title={paused ? '继续光环动画' : '暂停光环动画'} onClick={() => setPaused(!paused)}>{paused ? <Play size={15} aria-hidden="true" /> : <Pause size={15} aria-hidden="true" />}</button>}
          </div>
        </div>
      </div>
    </div>
  </section>
}
