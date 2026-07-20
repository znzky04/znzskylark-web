import { useEffect, useRef } from 'react'

type TrailPoint = {
  x: number
  y: number
  previousX: number
  previousY: number
  life: number
  width: number
  force: number
}

export function CursorWaterEffect() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')
    if (!canvas || !context) return

    const points: TrailPoint[] = []
    let animationFrame = 0
    let lastX = window.innerWidth / 2
    let lastY = window.innerHeight / 2

    const resize = () => {
      const ratio = window.devicePixelRatio || 1
      canvas.width = Math.round(window.innerWidth * ratio)
      canvas.height = Math.round(window.innerHeight * ratio)
      canvas.style.width = `${window.innerWidth}px`
      canvas.style.height = `${window.innerHeight}px`
      context.setTransform(ratio, 0, 0, ratio, 0, 0)
    }

    const addPoint = (x: number, y: number) => {
      const distance = Math.hypot(x - lastX, y - lastY)
      if (distance < 18) return

      points.push({
        x,
        y,
        previousX: lastX,
        previousY: lastY,
        life: 1,
        width: Math.min(110, 28 + distance * 0.62),
        force: Math.min(1, distance / 110),
      })

      if (points.length > 18) points.shift()
      lastX = x
      lastY = y
    }

    const handlePointerMove = (event: PointerEvent) => {
      addPoint(event.clientX, event.clientY)
    }

    const draw = () => {
      context.clearRect(0, 0, window.innerWidth, window.innerHeight)
      context.globalCompositeOperation = 'lighter'

      for (let index = points.length - 1; index >= 0; index -= 1) {
        const point = points[index]
        point.life -= 0.042
        if (point.life <= 0) {
          points.splice(index, 1)
          continue
        }

        const alpha = point.life * 0.58
        const controlX = (point.previousX + point.x) / 2
        const controlY = (point.previousY + point.y) / 2
        const width = point.width * (0.34 + point.life * 0.58)

        const gradient = context.createLinearGradient(point.previousX, point.previousY, point.x, point.y)
        gradient.addColorStop(0, `rgba(255,255,255,0)`)
        gradient.addColorStop(0.22, `rgba(220,250,255,${alpha * 0.62})`)
        gradient.addColorStop(0.56, `rgba(255,244,220,${alpha})`)
        gradient.addColorStop(1, `rgba(255,186,217,${alpha * 0.48})`)

        context.strokeStyle = gradient
        context.lineWidth = width
        context.lineCap = 'round'
        context.lineJoin = 'round'
        context.shadowColor = `rgba(220,250,255,${alpha * 0.68})`
        context.shadowBlur = 34 * point.life
        context.beginPath()
        context.moveTo(point.previousX, point.previousY)
        context.quadraticCurveTo(controlX, controlY, point.x, point.y)
        context.stroke()

        context.strokeStyle = `rgba(255,255,255,${alpha * 0.5})`
        context.lineWidth = Math.max(1, width * 0.08)
        context.shadowBlur = 12 * point.life
        context.beginPath()
        context.moveTo(point.previousX, point.previousY)
        context.quadraticCurveTo(controlX, controlY, point.x, point.y)
        context.stroke()
      }

      animationFrame = requestAnimationFrame(draw)
    }

    resize()
    window.addEventListener('resize', resize)
    window.addEventListener('pointermove', handlePointerMove, { passive: true })
    animationFrame = requestAnimationFrame(draw)

    return () => {
      cancelAnimationFrame(animationFrame)
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', handlePointerMove)
    }
  }, [])

  return <canvas ref={canvasRef} className="cursor-water-canvas" aria-hidden="true" />
}
