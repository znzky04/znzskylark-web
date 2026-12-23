import { useEffect, useEffectEvent } from 'react'

const quietTime = 60_000
// The article outlives the pet when someone hides and summons her again.
const dozedOnVisit = new WeakMap<Element, string>()

export function useReadingDoze(visit: string, enabled: boolean, onDoze: () => void) {
  const doze = useEffectEvent(onDoze)

  useEffect(() => {
    const content = document.querySelector('[data-route-content]')
    if (!enabled || !content) return
    const articleBody = '.notes-article-body .content-prose'
    let timer = 0
    let observer: MutationObserver | undefined

    function schedule() {
      window.clearTimeout(timer)
      const body = content?.querySelector(articleBody)
      if (!body || document.hidden || dozedOnVisit.get(body) === visit) return
      timer = window.setTimeout(() => {
        if (document.hidden || !body.isConnected) return
        dozedOnVisit.set(body, visit)
        doze()
      }, quietTime)
    }

    if (!content.querySelector(articleBody)) {
      observer = new MutationObserver(() => {
        if (content.querySelector(articleBody)) {
          observer?.disconnect()
          schedule()
        }
      })
      observer.observe(content, { childList: true, subtree: true })
    }
    schedule()
    const inputs = ['pointermove', 'pointerdown', 'keydown', 'scroll'] as const
    for (const input of inputs) window.addEventListener(input, schedule, { passive: true, capture: true })
    document.addEventListener('visibilitychange', schedule)
    return () => {
      window.clearTimeout(timer)
      observer?.disconnect()
      for (const input of inputs) window.removeEventListener(input, schedule, true)
      document.removeEventListener('visibilitychange', schedule)
    }
  }, [visit, enabled])
}
