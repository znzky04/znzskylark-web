import { useEffect, useMemo, useSyncExternalStore } from 'react'

export type ReadingBookmark = { path: string; title: string; passage: number; excerpt?: string }
const key = 'znzskylark:larkie-bookmark:v1'
const changed = 'reading-bookmark-changed'
const notePath = /^\/notes\/(?:life|study|games|anime)\/[^/?#]+\/?$/
const passagePrefix = 'larkie-passage-'

function storedBookmark() {
  try { return localStorage.getItem(key) } catch { return null }
}

function parseBookmark(raw: string | null): ReadingBookmark | null {
  try {
    const value = JSON.parse(raw || 'null')
    if (!value || typeof value.path !== 'string' || !notePath.test(value.path) ||
      typeof value.title !== 'string' || !Number.isSafeInteger(value.passage) || value.passage < 0) return null
    return { path: value.path, title: value.title, passage: value.passage,
      excerpt: typeof value.excerpt === 'string' ? value.excerpt : undefined }
  } catch { return null }
}

function subscribeBookmark(notify: () => void) {
  const storage = (event: StorageEvent) => { if (event.key === null || event.key === key) notify() }
  window.addEventListener(changed, notify)
  window.addEventListener('storage', storage)
  return () => {
    window.removeEventListener(changed, notify)
    window.removeEventListener('storage', storage)
  }
}

export function useReadingBookmark() {
  const raw = useSyncExternalStore(subscribeBookmark, storedBookmark)
  return useMemo(() => parseBookmark(raw), [raw])
}

function paragraphs() {
  return Array.from(document.querySelectorAll<HTMLElement>('.notes-article-body .content-prose > *'))
}

function passageText(element: HTMLElement) {
  return element.textContent?.replace(/\s+/g, ' ').trim() || ''
}

export function bookmarkHere(): ReadingBookmark | null {
  const title = document.querySelector('.notes-article h1')?.textContent?.trim()
  const blocks = paragraphs()
  if (!title || !blocks.length || !notePath.test(location.pathname)) return null
  const readingLine = Math.min(innerHeight * .35, 240)
  const current = blocks.findIndex(block => block.getBoundingClientRect().bottom >= readingLine)
  const passage = current < 0 ? blocks.length - 1 : current
  const text = passageText(blocks[passage])
  const excerpt = Array.from(text).slice(0, 72).join('')
  const bookmark = { path: location.pathname, title, passage, excerpt }
  localStorage.setItem(key, JSON.stringify(bookmark))
  window.dispatchEvent(new Event(changed))
  return bookmark
}

export function clearBookmark() {
  localStorage.removeItem(key)
  window.dispatchEvent(new Event(changed))
}
export const bookmarkUrl = (mark: ReadingBookmark) => `${mark.path}#${passagePrefix}${mark.passage + 1}`

export function focusPassage(passage: number) {
  const blocks = paragraphs()
  const mark = parseBookmark(storedBookmark())
  const excerpt = mark?.path === location.pathname && mark.passage === passage ? mark.excerpt : undefined
  let target = blocks[Math.min(passage, blocks.length - 1)]
  if (!target) return
  if (excerpt && !passageText(target).includes(excerpt)) {
    target = blocks.find(block => passageText(block).includes(excerpt)) ?? target
  }
  target.id ||= passagePrefix + (passage + 1)
  target.tabIndex = -1
  target.focus({ preventScroll: true })
  target.scrollIntoView({ block: 'start', behavior: 'instant' })
}

export function useBookmarkLanding(pathname: string, hash: string) {
  useEffect(() => {
    const match = /^#larkie-passage-([1-9]\d*)$/.exec(hash)
    if (!match || !notePath.test(pathname)) return
    const root = document.querySelector('[data-route-content]')
    if (!root) return
    let disposed = false
    let frame = 0
    const restore = () => {
      if (disposed || !paragraphs().length) return
      observer.disconnect()
      void document.fonts.ready.then(() => {
        if (disposed) return
        frame = requestAnimationFrame(() => focusPassage(Number(match[1]) - 1))
      })
    }
    const observer = new MutationObserver(restore)
    observer.observe(root, { childList: true, subtree: true })
    restore()
    return () => { disposed = true; observer.disconnect(); cancelAnimationFrame(frame) }
  }, [pathname, hash])
}
