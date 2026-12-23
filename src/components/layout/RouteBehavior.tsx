import { useEffect, useReducer, type RefObject } from 'react'
import { useLocation, useNavigationType } from 'react-router-dom'
import { restoreReadingPosition } from '../synthesis/readingPosition'

export type RoutePosition = { pathname: string; hash: string; settled: boolean }

// Kept inside the page Suspense boundary so lazy content exists before focus moves.
export function RouteBehavior({ position }: { position: RefObject<RoutePosition> }) {
  const { pathname, hash, key } = useLocation()
  // Selecting the current fragment again should bring it back into view.
  const fragmentVisit = hash ? key : undefined
  const navigationType = useNavigationType()
  const [historyReturn, recordReturn] = useReducer((count: number) => count + 1, 0)
  useEffect(() => {
    if (pathname !== '/') return
    // A rapid Back can skip the outgoing React render entirely. The browser still traversed history.
    const onPop = (event: PopStateEvent) => {
      if (location.pathname === pathname && location.hash === hash && event.state?.synthesisReadingPosition) recordReturn()
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [pathname, hash])
  useEffect(() => {
    // Redirect-only routes must not settle against their destination's DOM.
    if (['/worlds', '/explore', '/worlds/synthesis'].includes(pathname.replace(/\/$/, ''))) return
    const previous = position.current
    // A visitor can return before the outgoing article finished loading and settled.
    const returningToSynthesis = navigationType === 'POP' && previous.settled &&
      pathname === '/'
    const focusRequested = previous.settled && (previous.pathname !== pathname || previous.hash !== hash ||
      (Boolean(hash) && navigationType !== 'POP'))
    const root = document.querySelector<HTMLElement>('[data-route-content]')
    if (!root) return
    let frame = 0
    let finished = false
    let userFocusedContent = false
    let fontsReady = !hash && !returningToSynthesis

    const rememberFocus = (event: FocusEvent) => {
      // Back can focus the native fragment before we restore the project link.
      if (returningToSynthesis && history.state?.synthesisReadingPosition &&
        event.target instanceof Element && event.target.matches(':target')) return
      if (event.target instanceof Node && root.contains(event.target)) userFocusedContent = true
    }
    root.addEventListener('focusin', rememberFocus)

    const settle = () => {
      if (finished || !fontsReady) return
      const main = root.querySelector<HTMLElement>('main')
      if (!main || main.getAttribute('aria-busy') === 'true') return
      let targetId = hash.slice(1)
      try { targetId = decodeURIComponent(targetId) } catch { /* Preserve malformed hash text as a literal ID. */ }
      if (pathname === '/') {
        const legacySections: Record<string, string> = { projects: 'world-work', profile: 'world-about', contact: 'world-about', hero: 'synthesis-main', 'notes-gateway': 'synthesis-writing' }
        targetId = legacySections[targetId] ?? targetId
      } else if (targetId === 'notes-gateway') targetId = 'site-notes-link'
      const target = (targetId ? document.getElementById(targetId) : null) || main.querySelector<HTMLElement>('h1') || main
      const active = document.activeElement
      const editing = active instanceof HTMLElement && root.contains(active) && active.matches('input, textarea, select, [contenteditable="true"]')
      finished = true
      position.current = { pathname, hash, settled: true }
      observer.disconnect()
      root.removeEventListener('focusin', rememberFocus)
      if (editing || userFocusedContent) return
      if (returningToSynthesis && restoreReadingPosition()) return
      if (targetId) target.scrollIntoView({ behavior: 'instant' })
      else window.scrollTo({ top: 0, behavior: 'instant' })
      if (focusRequested) {
        if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1')
        target.focus({ preventScroll: Boolean(targetId) })
      }
    }
    const schedule = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(settle)
    }
    const observer = new MutationObserver(schedule)
    observer.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['aria-busy'] })
    if (!fontsReady) void document.fonts.ready.then(() => { fontsReady = true; if (!finished) schedule() })
    else schedule()
    return () => {
      finished = true
      cancelAnimationFrame(frame)
      observer.disconnect()
      root.removeEventListener('focusin', rememberFocus)
    }
  }, [pathname, hash, fragmentVisit, navigationType, position, historyReturn])
  return null
}
