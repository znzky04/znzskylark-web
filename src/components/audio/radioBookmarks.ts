export type RadioBookmarkValue = { at: number; note: string }

export const radioBookmarkChanged = 'radio-bookmark-changed'
export const radioBookmarkJump = 'radio-bookmark-jump'
const pageOnly = new Map<string, RadioBookmarkValue>()

export function readRadioBookmark(src: string, duration: number): RadioBookmarkValue | undefined {
  const temporary = pageOnly.get(src)
  if (temporary) return temporary
  let legacy: RadioBookmarkValue | undefined
  try {
    // The four OGG tracks used a local review URL before the public release.
    const previousSrc = src.endsWith('.ogg') ? src.replace('/audio/', '/design-assets/local-radio/') : src
    const read = (version: string) => localStorage.getItem(`larkhesia.radio.bookmark.${version}:${src}`) ??
      localStorage.getItem(`larkhesia.radio.bookmark.${version}:${previousSrc}`)
    const oldTime = read('v1')
    if (oldTime !== null && /^\d+$/.test(oldTime) && Number(oldTime) < duration) {
      legacy = { at: Number(oldTime), note: '' }
    }
    const stored = read('v2')
    if (stored !== null) {
      const value = JSON.parse(stored)
      if (value && Number.isInteger(value.at) && value.at >= 0 && value.at < duration && typeof value.note === 'string') {
        return { at: value.at, note: value.note }
      }
    }
  } catch {
    // A bad newer record can still have a usable legacy position.
  }
  return legacy
}

export function saveRadioBookmark(src: string, bookmark: RadioBookmarkValue) {
  let persisted = true
  try {
    localStorage.setItem(`larkhesia.radio.bookmark.v2:${src}`, JSON.stringify(bookmark))
    pageOnly.delete(src)
  } catch {
    pageOnly.set(src, bookmark)
    persisted = false
  }
  window.dispatchEvent(new Event(radioBookmarkChanged))
  return persisted
}
