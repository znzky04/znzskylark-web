import type { MouseEvent } from 'react'

type ReadingPosition = { top: number; href: string; occurrence: number }

function matchingLinks(href: string) {
  return Array.from(document.querySelectorAll<HTMLAnchorElement>('.syn-shell a[href]')).filter(link => link.href === href)
}

export function rememberReadingPosition(event: MouseEvent<HTMLDivElement>) {
  if (event.button !== 0 || event.altKey || event.ctrlKey || event.shiftKey || event.metaKey) return
  const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[href]') : null
  if (!link || link.target === '_blank' || link.origin !== location.origin || link.pathname === location.pathname) return
  const position: ReadingPosition = { top: window.scrollY, href: link.href, occurrence: matchingLinks(link.href).indexOf(link) }
  history.replaceState({ ...history.state, synthesisReadingPosition: position }, '')
}

export function restoreReadingPosition() {
  const saved: ReadingPosition | undefined = history.state?.synthesisReadingPosition
  if (!saved || !Number.isFinite(saved.top)) return false
  window.scrollTo({ top: saved.top, behavior: 'instant' })
  matchingLinks(saved.href)[saved.occurrence]?.focus({ preventScroll: true })
  return true
}
