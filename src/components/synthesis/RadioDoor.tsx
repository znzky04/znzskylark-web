import { useRef, type CSSProperties, type PointerEvent } from 'react'
import '../../styles/radio-door.css'

type RadioDoorProps = {
  openness: number
  onChange: (value: number) => void
  disabled: boolean
}

export function RadioDoor({ openness, onChange, disabled }: RadioDoorProps) {
  const gesture = useRef<{ id: number; x: number; start: number; moved: boolean } | null>(null)
  const slider = useRef<HTMLInputElement>(null)
  const amount = Math.round(openness * 100)
  const style = {
    '--room-open': openness,
    '--door-angle': `${openness * 71}deg`,
    '--door-gap': 1 - Math.cos(openness * 71 * Math.PI / 180),
    '--light-width': `${openness * 41}%`,
    '--door-value': `${amount}%`,
  } as CSSProperties

  function startDrag(event: PointerEvent<HTMLDivElement>) {
    if (disabled || !event.isPrimary || event.button !== 0) return
    gesture.current = { id: event.pointerId, x: event.clientX, start: openness, moved: false }
    event.currentTarget.setPointerCapture(event.pointerId)
    slider.current?.focus({ preventScroll: true })
  }

  function drag(event: PointerEvent<HTMLDivElement>) {
    const active = gesture.current
    if (!active || disabled || event.pointerId !== active.id) return
    const distance = event.clientX - active.x
    if (Math.abs(distance) < 3 && !active.moved) return
    active.moved = true
    const travel = Math.min(255, event.currentTarget.clientWidth * 0.6)
    onChange(Math.max(0, Math.min(1, active.start + distance / travel)))
  }

  function endDrag(event: PointerEvent<HTMLDivElement>) {
    const active = gesture.current
    if (!active || event.pointerId !== active.id) return
    gesture.current = null
    if (!disabled && !active.moved) onChange(openness >= 0.95 ? 0 : 1)
  }

  return <div className="radio-door" style={style} data-disabled={disabled} title="左右拖门，试听同一段音乐的远近">
    <div className="radio-door-scene" aria-hidden="true" onPointerDown={startDrag} onPointerMove={drag}
      onPointerUp={endDrag} onPointerCancel={() => { gesture.current = null }}>
      <div className="radio-door-falloff" />
      <div className="radio-door-floor" />
      <div className="radio-door-spill" />
      <div className="radio-door-frame">
        <div className="radio-door-room"><div className="radio-door-speaker"><i /></div></div>
        <div className="radio-door-leaf"><div className="radio-door-panel" /><i className="radio-door-handle" /></div>
      </div>
    </div>
    <label className="radio-door-control">
      <span aria-hidden="true">隔门</span>
      <input ref={slider} type="range" min="0" max="100" step="1" value={amount} disabled={disabled}
        aria-label="推拉房门" aria-valuetext={`开门 ${amount}%`}
        onChange={event => onChange(Number(event.currentTarget.value) / 100)} />
      <span aria-hidden="true">原声</span>
    </label>
  </div>
}
