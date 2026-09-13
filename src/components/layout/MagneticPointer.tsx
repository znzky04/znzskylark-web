import { useEffect, useRef } from 'react'

const targetSelector = '[data-magnetic], .nav-dock__link, .audio-control button'

export function MagneticPointer() {
  const pointerRef = useRef<HTMLDivElement | null>(null)
  const targetRef = useRef<Element | null>(null)
  const positionRef = useRef({ x: 0, y: 0 })
  const renderedRef = useRef({ x: 0, y: 0 })
  const frameRef = useRef<number | null>(null)

  useEffect(() => {
    const pointer = pointerRef.current
    if (!pointer) return

    const render = () => {
      renderedRef.current.x += (positionRef.current.x - renderedRef.current.x) * 0.22
      renderedRef.current.y += (positionRef.current.y - renderedRef.current.y) * 0.22
      pointer.style.transform = `translate3d(${renderedRef.current.x}px, ${renderedRef.current.y}px, 0)`
      frameRef.current = requestAnimationFrame(render)
    }

    const move = (event: PointerEvent) => {
      const target = targetRef.current
      let x = event.clientX
      let y = event.clientY

      if (target) {
        const rect = target.getBoundingClientRect()
        const centerX = rect.left + rect.width / 2
        const centerY = rect.top + rect.height / 2
        x = centerX + (x - centerX) * 0.18
        y = centerY + (y - centerY) * 0.18
      }

      positionRef.current = { x, y }
    }

    const over = (event: PointerEvent) => {
      const target = (event.target as Element | null)?.closest(targetSelector)
      if (!target) return

      targetRef.current = target
      const rect = target.getBoundingClientRect()
      const padding = 14
      pointer.style.setProperty('--pointer-width', `${Math.min(rect.width + padding, 132)}px`)
      pointer.style.setProperty('--pointer-height', `${Math.min(rect.height + padding, 62)}px`)
      pointer.classList.add('magnetic-pointer--active')
    }

    const out = (event: PointerEvent) => {
      const target = targetRef.current
      if (!target) return

      const nextTarget = event.relatedTarget instanceof Element ? event.relatedTarget : null
      if (nextTarget && target.contains(nextTarget)) return

      targetRef.current = null
      pointer.style.setProperty('--pointer-width', '28px')
      pointer.style.setProperty('--pointer-height', '28px')
      pointer.classList.remove('magnetic-pointer--active')
    }

    frameRef.current = requestAnimationFrame(render)
    window.addEventListener('pointermove', move, { passive: true })
    document.addEventListener('pointerover', over)
    document.addEventListener('pointerout', out)

    return () => {
      window.removeEventListener('pointermove', move)
      document.removeEventListener('pointerover', over)
      document.removeEventListener('pointerout', out)
      if (frameRef.current) cancelAnimationFrame(frameRef.current)
    }
  }, [])

  return (
    <div ref={pointerRef} className="magnetic-pointer" aria-hidden="true">
      <span />
      <span />
      <span />
      <span />
    </div>
  )
}
