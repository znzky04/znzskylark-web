import { useRef, type HTMLAttributes, type MouseEvent, type PropsWithChildren } from 'react'

type HolographicPanelProps = PropsWithChildren<HTMLAttributes<HTMLDivElement>>

export function HolographicPanel({ children, className = '', onMouseMove, onMouseLeave, ...props }: HolographicPanelProps) {
  const panelRef = useRef<HTMLDivElement | null>(null)

  const handleMouseMove = (event: MouseEvent<HTMLDivElement>) => {
    const panel = panelRef.current
    if (!panel) return

    const rect = panel.getBoundingClientRect()
    const x = event.clientX - rect.left
    const y = event.clientY - rect.top
    const rotateX = (y - rect.height / 2) / 34
    const rotateY = (rect.width / 2 - x) / 34

    panel.style.setProperty('--holo-x', `${x}px`)
    panel.style.setProperty('--holo-y', `${y}px`)
    panel.style.setProperty('--holo-bg-x', `${(x / rect.width) * 100}%`)
    panel.style.setProperty('--holo-bg-y', `${(y / rect.height) * 100}%`)
    panel.style.transform = `perspective(1200px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`
    onMouseMove?.(event)
  }

  const handleMouseLeave = (event: MouseEvent<HTMLDivElement>) => {
    const panel = panelRef.current
    if (!panel) return

    panel.style.setProperty('--holo-x', '50%')
    panel.style.setProperty('--holo-y', '50%')
    panel.style.setProperty('--holo-bg-x', '50%')
    panel.style.setProperty('--holo-bg-y', '50%')
    panel.style.transform = 'perspective(1200px) rotateX(0deg) rotateY(0deg)'
    onMouseLeave?.(event)
  }

  return (
    <div
      ref={panelRef}
      className={`holographic-panel ${className}`}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      {...props}
    >
      {children}
      <div className="holographic-panel__glow" aria-hidden="true" />
    </div>
  )
}
