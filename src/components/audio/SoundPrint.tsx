import { useEffect, useRef, type MutableRefObject } from 'react'

type SoundPrintProps = {
  className: string
  levelRef: MutableRefObject<number>
  playing: boolean
  channel: number
  paused: boolean
  reduced: boolean
}

export function SoundPrint({ className, levelRef, playing, channel, paused, reduced }: SoundPrintProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')
    if (!canvas || !context) return
    let width = 0
    let height = 0
    let frame = 0
    let visible = true
    let phase = 0
    let lastTime = 0

    const draw = () => {
      context.clearRect(0, 0, width, height)
      const energy = playing && !paused && !reduced ? levelRef.current : 0
      const center = height * 0.5
      const lines = width < 450 ? 62 : 98

      for (let line = 0; line < lines; line += 1) {
        const depth = line / (lines - 1)
        const offset = (depth - 0.5) * height * 0.24
        context.beginPath()
        context.strokeStyle = line % 13 === 0 ? '#d9e68a' : channel === 0 ? '#f3d8c4' : '#efb0b0'
        context.globalAlpha = line % 13 === 0 ? 0.75 : 0.19 + Math.sin(depth * Math.PI) * 0.31
        context.lineWidth = line % 13 === 0 ? 0.9 : 0.65
        for (let point = 0; point <= 250; point += 1) {
          const t = point / 250
          const taper = Math.sin(t * Math.PI) ** 0.7
          const hill = Math.exp(-((t - 0.37 - depth * 0.12) ** 2) / 0.018)
          const secondHill = Math.exp(-((t - 0.77 + depth * 0.09) ** 2) / 0.027)
          const envelope = (hill * 0.75 + secondHill * 0.43) * height * (0.24 + energy * 0.11)
          const folding = Math.sin(t * (channel === 0 ? 16 : 22) + depth * 3.9 + phase)
          const fine = Math.sin(t * 42 - depth * 7 + phase * 0.7) * height * 0.025 * taper
          const y = center + offset * taper + envelope * folding + fine
          if (point === 0) context.moveTo(t * width, y)
          else context.lineTo(t * width, y)
        }
        context.stroke()
      }
      context.globalAlpha = 1
    }

    const animate = (time: number) => {
      phase += Math.min(time - (lastTime || time), 40) * (0.00016 + levelRef.current * 0.0006)
      lastTime = time
      draw()
      frame = requestAnimationFrame(animate)
    }
    const sync = () => {
      cancelAnimationFrame(frame)
      frame = 0
      lastTime = 0
      draw()
      if (playing && !paused && !reduced && visible && !document.hidden) frame = requestAnimationFrame(animate)
    }
    const resize = () => {
      const bounds = canvas.getBoundingClientRect()
      width = bounds.width
      height = bounds.height
      const ratio = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.round(width * ratio)
      canvas.height = Math.round(height * ratio)
      context.setTransform(ratio, 0, 0, ratio, 0, 0)
      sync()
    }
    const resizeObserver = new ResizeObserver(resize)
    const intersectionObserver = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync() })
    resizeObserver.observe(canvas)
    intersectionObserver.observe(canvas)
    document.addEventListener('visibilitychange', sync)
    resize()
    return () => {
      cancelAnimationFrame(frame)
      resizeObserver.disconnect()
      intersectionObserver.disconnect()
      document.removeEventListener('visibilitychange', sync)
    }
  }, [channel, levelRef, paused, playing, reduced])

  return <canvas className={className} ref={canvasRef} aria-hidden="true" />
}
