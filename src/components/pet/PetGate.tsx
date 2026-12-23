import { lazy, Suspense, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useLocation } from 'react-router-dom'
import { useBookmarkLanding } from './readingBookmark'
import { PetVisibilityContext } from './petVisibility'
import './pet-call.css'

const WebPet = lazy(() => import('./WebPet').then((module) => ({ default: module.WebPet })))

function useDesktopViewport() {
  const [isDesktop, setIsDesktop] = useState(() => window.matchMedia('(min-width: 900px)').matches)

  useEffect(() => {
    const query = window.matchMedia('(min-width: 900px)')
    const update = () => setIsDesktop(query.matches)

    update()
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])

  return isDesktop
}

export function PetGate({ journalHeader }: { journalHeader?: HTMLElement | null }) {
  const { pathname, hash } = useLocation()
  useBookmarkLanding(pathname, hash)
  const isDesktop = useDesktopViewport()
  const visibility = useContext(PetVisibilityContext)
  const callButton = useRef<HTMLButtonElement>(null)
  const pagePath = pathname.replace(/\/+$/, '')
  const isPrivateWorkspace =
    pagePath === '/notes/new' ||
    pagePath === '/notes/author' ||
    pagePath.endsWith('/edit')

  const hidden = visibility?.[0] === 'hidden' && !isPrivateWorkspace
  const [zoomCorner, setZoomCorner] = useState<{ right: number; bottom: number } | null>(null)
  useLayoutEffect(() => {
    const viewport = window.visualViewport
    if (!hidden || !viewport) return
    const place = () => {
      setZoomCorner(viewport.scale > 1 ? {
        right: window.innerWidth - viewport.offsetLeft - viewport.width,
        bottom: window.innerHeight - viewport.offsetTop - viewport.height,
      } : null)
    }
    place()
    viewport.addEventListener('resize', place)
    viewport.addEventListener('scroll', place)
    return () => {
      viewport.removeEventListener('resize', place)
      viewport.removeEventListener('scroll', place)
    }
  }, [hidden])

  if (isPrivateWorkspace || !visibility) return null
  const [state, setState] = visibility
  if (state === 'hidden') {
    const inHeader = !zoomCorner && !isDesktop && pagePath.startsWith('/notes')
    const button = <button ref={callButton} type="button" onClick={() => setState('called')}>
      召唤惠{!inHeader && <span aria-hidden="true">↗</span>}
    </button>
    if (inHeader) return journalHeader ? createPortal(button, journalHeader) : null
    return <div className="pet-call" style={zoomCorner
      ? { transform: `translate(${-zoomCorner.right}px, ${-zoomCorner.bottom}px)` } : undefined}>{button}</div>
  }

  return (
    <Suspense fallback={null}>
      <WebPet mobile={!isDesktop} variant={pathname.startsWith('/notes') ? 'notes' : 'home'}
        onDismiss={() => {
          setState('hidden')
          requestAnimationFrame(() => callButton.current?.focus({ preventScroll: true }))
        }}
        onCalledMount={state === 'called' ? () => setState('visible') : undefined} />
    </Suspense>
  )
}
