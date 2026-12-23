import { ArrowUp, EyeOff } from 'lucide-react'
import {
  useCallback,
  useEffect,
  useEffectEvent,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import { useLocation, useMatch } from 'react-router-dom'
import { useAudioRuntime } from '../audio/audioRuntime'
import { useRadioBookmarkCue } from '../audio/useRadioBookmarkCue'
import { PetCompanionPanel } from './PetCompanionPanel'
import { HuiSprite } from './HuiSprite'
import { greetings, huiAssets, idleActions, type Gesture, type WheelAction } from './huiAssets'
import { HuiGesture } from './HuiGesture'
import { HuiPeek } from './HuiPeek'
import { HuiDeparture } from './HuiDeparture'
import { usePrepareHuiBeat } from './huiClipCache'
import { usePetPerch } from './usePetPerch'
import { useReadingDoze } from './useReadingDoze'
import './web-pet.css'

type PetPosition = { x: number; y: number }
type PetPreferences = { autoIdle: boolean; xRatio: number | null; yRatio: number | null }
type QueuedGesture = { action: Gesture; greeting?: true; selection?: number }

const PREFS_KEY = 'znzskylark:larkie-prefs:v1'
const EDGE_GAP = 18
const SLEEP_DELAY = 60_000
const IDLE_ACTION_DELAY = 24_000

function loadPreferences(): PetPreferences {
  try {
    const value = JSON.parse(localStorage.getItem(PREFS_KEY) ?? '{}') as Partial<PetPreferences>
    return {
      autoIdle: value.autoIdle !== false,
      xRatio: typeof value.xRatio === 'number' ? value.xRatio : null,
      yRatio: typeof value.yRatio === 'number' ? value.yRatio : null,
    }
  } catch {
    return { autoIdle: true, xRatio: null, yRatio: null }
  }
}

function clampPosition(position: PetPosition, element: HTMLElement): PetPosition {
  const viewport = window.visualViewport
  const left = viewport?.offsetLeft ?? 0
  const top = viewport?.offsetTop ?? 0
  const maxX = left + Math.max(EDGE_GAP, (viewport?.width ?? window.innerWidth) - element.offsetWidth - EDGE_GAP)
  const maxY = top + Math.max(EDGE_GAP, (viewport?.height ?? window.innerHeight) - element.offsetHeight - EDGE_GAP)

  return {
    x: Math.min(maxX, Math.max(left + EDGE_GAP, position.x)),
    y: Math.min(maxY, Math.max(top + EDGE_GAP, position.y)),
  }
}

function positionFromPreferences(preferences: Pick<PetPreferences, 'xRatio' | 'yRatio'>, element: HTMLElement): PetPosition {
  const maxX = Math.max(EDGE_GAP, window.innerWidth - element.offsetWidth - EDGE_GAP)
  const maxY = Math.max(EDGE_GAP, window.innerHeight - element.offsetHeight - EDGE_GAP)

  return {
    x: preferences.xRatio === null ? maxX : EDGE_GAP + preferences.xRatio * (maxX - EDGE_GAP),
    y: preferences.yRatio === null ? maxY : EDGE_GAP + preferences.yRatio * (maxY - EDGE_GAP),
  }
}

type WebPetProps = {
  variant: 'home' | 'notes'
  mobile: boolean
  onDismiss: () => void
  onCalledMount?: () => void
}

export function WebPet({ variant, mobile, onDismiss, onCalledMount }: WebPetProps) {
  const { playing, levelRef } = useAudioRuntime()
  const visit = useLocation().key
  const articleRoute = useMatch('/notes/:category/:slug')
  const reading = Boolean(articleRoute && huiAssets.gestures.doze)
  const rootRef = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const returnFocus = useRef(Boolean(onCalledMount))
  const suppressClick = useRef(false)
  const panelId = useId()
  const [panelOpen, setPanelOpen] = useState(false)
  const lastActivityRef = useRef(Date.now())
  const dragRef = useRef<{
    pointerId: number
    startX: number
    startY: number
    origin: PetPosition
    moved: boolean
  } | null>(null)
  const [initialPreferences] = useState(loadPreferences)
  const preferencesRef = useRef(initialPreferences)
  const [autoIdle, setAutoIdle] = useState(initialPreferences.autoIdle)
  const [position, setPosition] = useState<PetPosition>({ x: 0, y: 0 })
  const mobilePosition = useRef<PetPosition | null>(null)
  const [ready, setReady] = useState(false)
  const [departing, setDeparting] = useState(false)
  const dismissalPending = useRef(false)
  const [dragging, setDragging] = useState(false)
  const [sleeping, setSleeping] = useState(false)
  const [burst, setBurst] = useState(0)
  const [reducedMotion, setReducedMotion] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [gestures, setGestures] = useState<QueuedGesture[]>(() => onCalledMount && !reducedMotion
    ? [{ action: 'peek' }, { action: 'jump' }] : [])
  const [started, setStarted] = useState<QueuedGesture>()
  const [failedAction, setFailedAction] = useState<Gesture>()
  const nextSelection = useRef(0)
  const nextGreeting = useRef(0)
  const nextIdle = useRef(0)
  const active = reducedMotion ? undefined : gestures[0]
  const activeGesture = active?.action
  const pending = gestures.length > 1 ? gestures[gestures.length - 1].action : undefined
  const queuedAction = pending === 'jump' || pending === 'peek' ? undefined : pending
  const arriving = activeGesture === 'peek' || activeGesture === 'jump'
  const restingState = playing ? 'music' : sleeping ? 'sleeping' : 'idle'
  const visualState = departing ? 'departure' : arriving ? 'arrival' : activeGesture ?? restingState
  const available = ready && !departing && !reducedMotion && !activeGesture && !panelOpen && !dragging
  usePrepareHuiBeat(ready && playing && !reducedMotion && !departing)
  useReadingDoze(visit, reading && available && autoIdle && !playing, () => setGestures([{ action: 'doze' }]))
  useRadioBookmarkCue(() => {
    if (!available || !huiAssets.gestures.beat) return false
    setGestures([{ action: 'beat' }])
    return true
  })
  const startGesture = useCallback(() => {
    setStarted(active)
    setFailedAction(undefined)
  }, [active])
  const finishGesture = useCallback((success: boolean) => {
    if (!success && active?.selection !== undefined) setFailedAction(active.action)
    const skip = !success && active?.action === 'peek' ? 2 : 1
    setGestures(current => current[0] === active ? current.slice(skip) : current)
  }, [active])

  function chooseAction(action: WheelAction) {
    if (reducedMotion) return
    lastActivityRef.current = Date.now()
    setSleeping(false)
    setFailedAction(undefined)
    const selected = { action, selection: nextSelection.current++ }
    setGestures(current => {
      const first = current[0]
      if (!first) return [selected]
      if (first.action === 'peek') return [...current.slice(0, 2), selected]
      if (first.action === 'jump') return [first, selected]
      if (first.greeting) return [selected]
      if (first !== started) {
        // A second tap on a pending selection reuses its in-flight download.
        return first.action === action && first.selection !== undefined ? [first] : [selected]
      }
      return [first, selected]
    })
  }

  function greet() {
    if (reducedMotion || queuedAction) return
    setFailedAction(undefined)
    const greeting = greetings[nextGreeting.current]
    nextGreeting.current = (nextGreeting.current + 1) % greetings.length
    setGestures(current => [...current, { action: greeting, greeting: true }])
    setBurst(current => current + 1)
  }

  const savePreferences = (next: Partial<PetPreferences>) => {
    preferencesRef.current = { ...preferencesRef.current, ...next }
    try { localStorage.setItem(PREFS_KEY, JSON.stringify(preferencesRef.current)) }
    catch { /* Preferences still apply in memory. */ }
  }

  const savePosition = (nextPosition: PetPosition) => {
    if (mobile) {
      mobilePosition.current = {
        x: nextPosition.x - (window.visualViewport?.offsetLeft ?? 0),
        y: nextPosition.y - (window.visualViewport?.offsetTop ?? 0),
      }
      return
    }
    const element = rootRef.current
    if (!element) return

    const maxX = Math.max(EDGE_GAP, window.innerWidth - element.offsetWidth - EDGE_GAP)
    const maxY = Math.max(EDGE_GAP, window.innerHeight - element.offsetHeight - EDGE_GAP)
    savePreferences({
      xRatio: maxX === EDGE_GAP ? 1 : (nextPosition.x - EDGE_GAP) / (maxX - EDGE_GAP),
      yRatio: maxY === EDGE_GAP ? 1 : (nextPosition.y - EDGE_GAP) / (maxY - EDGE_GAP),
    })
  }

  useEffect(() => {
    const element = rootRef.current
    if (!element) return

    const viewport = window.visualViewport
    const place = () => {
      setPosition(mobile
        ? clampPosition({
            x: (viewport?.offsetLeft ?? 0) + (mobilePosition.current?.x ?? window.innerWidth),
            y: (viewport?.offsetTop ?? 0) + (mobilePosition.current?.y ?? window.innerHeight),
          }, element)
        : positionFromPreferences(preferencesRef.current, element))
      setReady(true)
    }

    place()
    window.addEventListener('resize', place)
    if (mobile) {
      viewport?.addEventListener('resize', place)
      viewport?.addEventListener('scroll', place)
    }
    return () => {
      window.removeEventListener('resize', place)
      viewport?.removeEventListener('resize', place)
      viewport?.removeEventListener('scroll', place)
    }
  }, [variant, mobile])

  const canPerch = available && !mobile
    && preferencesRef.current.xRatio === null && preferencesRef.current.yRatio === null
  usePetPerch(rootRef, canPerch, setPosition)

  useEffect(() => {
    if (reading || !available || !autoIdle || playing || sleeping) return
    let timer: number
    function schedule() {
      window.clearTimeout(timer)
      if (document.hidden) return
      timer = window.setTimeout(() => {
        const action = idleActions[nextIdle.current]
        nextIdle.current = (nextIdle.current + 1) % idleActions.length
        setGestures(current => current.length ? current : [{ action }])
      }, IDLE_ACTION_DELAY)
    }
    schedule()
    document.addEventListener('visibilitychange', schedule)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', schedule)
    }
  }, [reading, available, autoIdle, playing, sleeping])

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => {
      setReducedMotion(query.matches)
      if (query.matches) setGestures([])
    }
    update()
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])

  useEffect(() => {
    if (returnFocus.current) {
      trigger.current?.focus({ preventScroll: true })
      returnFocus.current = false
      onCalledMount?.()
    }
  }, [onCalledMount])

  useEffect(() => {
    const markActive = () => {
      lastActivityRef.current = Date.now()
      setSleeping(false)
    }
    markActive()
    if (reading) return
    const checkSleep = window.setInterval(() => {
      if (!playing && Date.now() - lastActivityRef.current >= SLEEP_DELAY) setSleeping(true)
    }, 5_000)
    window.addEventListener('pointermove', markActive, { passive: true })
    window.addEventListener('keydown', markActive)
    window.addEventListener('scroll', markActive, { passive: true })
    return () => {
      window.clearInterval(checkSleep)
      window.removeEventListener('pointermove', markActive)
      window.removeEventListener('keydown', markActive)
      window.removeEventListener('scroll', markActive)
    }
  }, [playing, reading])

  useEffect(() => {
    const element = rootRef.current
    if (!element) return
    element.style.setProperty('--pet-level', '0')
    if (reducedMotion || !playing) return

    let frame = 0
    const updateLevel = () => {
      element.style.setProperty('--pet-level', String(levelRef.current))
      frame = requestAnimationFrame(updateLevel)
    }
    frame = requestAnimationFrame(updateLevel)
    return () => cancelAnimationFrame(frame)
  }, [levelRef, playing, reducedMotion])

  const handlePointerDown = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0 || !event.isPrimary) return
    suppressClick.current = false
    const box = rootRef.current?.getBoundingClientRect()
    event.currentTarget.setPointerCapture(event.pointerId)
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      origin: box ? { x: box.left, y: box.top } : position,
      moved: false,
    }
    setDragging(true)
  }

  const handlePointerMove = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const drag = dragRef.current
    const element = rootRef.current
    if (!drag || !element || drag.pointerId !== event.pointerId) return

    const dx = event.clientX - drag.startX
    const dy = event.clientY - drag.startY
    if (Math.hypot(dx, dy) > 4 && !drag.moved) {
      drag.moved = true
      if (activeGesture) setGestures([])
      if (panelOpen) closePanel()
    }
    if (!drag.moved) return
    setPosition(clampPosition({ x: drag.origin.x + dx, y: drag.origin.y + dy }, element))
  }

  const handlePointerUp = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return
    event.currentTarget.releasePointerCapture(event.pointerId)
    dragRef.current = null
    setDragging(false)
    suppressClick.current = drag.moved
    if (drag.moved) {
      const element = rootRef.current
      if (element) savePosition(clampPosition({
        x: drag.origin.x + event.clientX - drag.startX,
        y: drag.origin.y + event.clientY - drag.startY,
      }, element))
    }
  }

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    const element = rootRef.current
    if (!element || !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return
    event.preventDefault()
    if (activeGesture) setGestures([])
    if (panelOpen) closePanel()
    const step = event.shiftKey ? 30 : 10
    const box = element.getBoundingClientRect()
    const next = clampPosition({
      x: box.left + (event.key === 'ArrowRight' ? step : event.key === 'ArrowLeft' ? -step : 0),
      y: box.top + (event.key === 'ArrowDown' ? step : event.key === 'ArrowUp' ? -step : 0),
    }, element)
    setPosition(next)
    savePosition(next)
  }

  const goToTop = () => {
    lastActivityRef.current = Date.now()
    window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' })
  }

  const closePanel = () => {
    panelRef.current?.hidePopover?.()
    setPanelOpen(false)
    trigger.current?.focus({ preventScroll: true })
  }

  function finishDismissal() {
    if (!dismissalPending.current) return
    dismissalPending.current = false
    onDismiss()
  }
  const finishPending = useEffectEvent(finishDismissal)
  useEffect(() => () => finishPending(), [])
  useEffect(() => {
    if (departing && reducedMotion) finishPending()
  }, [departing, reducedMotion])
  function hidePet() {
    if (dismissalPending.current) return
    dismissalPending.current = true
    if (reducedMotion || document.hidden || arriving) {
      finishDismissal()
      return
    }
    panelRef.current?.hidePopover?.()
    setPanelOpen(false)
    setGestures([])
    setDeparting(true)
  }

  const sprite = activeGesture === 'peek' ? <HuiPeek onFinish={finishGesture} /> : activeGesture
    ? <HuiGesture key={active?.selection ?? activeGesture} action={activeGesture} onStart={startGesture} onFinish={finishGesture} />
    : <HuiSprite className="web-pet__sprite" state={restingState} reducedMotion={reducedMotion} />

  return (<>
    <div
      ref={rootRef}
      className={`web-pet web-pet--${variant} web-pet--${visualState}${dragging ? ' is-dragging' : ''}${ready ? ' is-ready' : ''}`}
      style={{
        transform: `translate3d(${position.x}px, ${position.y}px, 0)`,
        '--hui-standing': `url("${huiAssets.standing}")`,
      } as CSSProperties}
      data-wide-body={huiAssets.wideBody || undefined}
      data-state={visualState}
      inert={departing}
    >
      <button
        type="button"
        className="web-pet__top"
        onClick={goToTop}
        aria-label="回到顶部"
        title="回到顶部"
      >
        <ArrowUp size={15} aria-hidden="true" />
      </button>

      <button
        type="button"
        className="web-pet__hide"
        onClick={hidePet}
        onPointerDown={(event) => event.stopPropagation()}
        aria-label="暂时隐藏惠"
        title="隐藏惠"
      >
        <EyeOff size={14} aria-hidden="true" />
      </button>

      <button
        type="button"
        ref={trigger}
        className="web-pet__touch"
        {...('commandForElement' in HTMLButtonElement.prototype
          ? { commandfor: panelId, command: 'toggle-popover' }
          : { popoverTarget: panelId })}
        aria-expanded={panelOpen}
        aria-controls={panelId}
        onClick={event => {
          if (suppressClick.current && event.detail !== 0) {
            suppressClick.current = false
            event.preventDefault()
            return
          }
          lastActivityRef.current = Date.now()
          setSleeping(false)
          if (!panelOpen) greet()
          if (!('showPopover' in HTMLElement.prototype)) setPanelOpen(value => !value)
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={() => { dragRef.current = null; setDragging(false) }}
        onKeyDown={handleKeyDown}
        aria-label="和惠说话"
        title="点我说话，拖动或用方向键移动"
      >
        <span className="web-pet__character">
          <span className="web-pet__aura" aria-hidden="true" />
          <span className="web-pet__orbit-glints" aria-hidden="true">
            <i />
            <i />
          </span>
          <span className="web-pet__music-notes" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          {departing ? <HuiDeparture onFinish={finishDismissal} /> : arriving
            ? <span className="web-pet__entry" data-custom-position={preferencesRef.current.xRatio !== null}>
                {sprite}
              </span>
            : sprite}
        </span>
        <span key={burst} className="web-pet__burst" aria-hidden="true">
          {Array.from({ length: 4 }, (_, index) => <i key={index} />)}
        </span>
      </button>
    </div>
    {!departing && <PetCompanionPanel id={panelId} panelRef={panelRef} trigger={trigger} position={position} open={panelOpen} onHideMobile={mobile ? hidePet : undefined} onTop={goToTop}
      activeGesture={activeGesture} gestureStarted={Boolean(active && started === active)} failedAction={failedAction}
      queuedAction={queuedAction} reducedMotion={reducedMotion}
      autoIdle={autoIdle} onChooseAction={chooseAction} onToggleAutoIdle={() => {
        const next = !autoIdle
        setAutoIdle(next)
        savePreferences({ autoIdle: next })
      }}
      onOpenChange={setPanelOpen} close={closePanel} />}
  </>)
}
