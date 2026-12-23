import { useEffect } from 'react'
import { huiAssets } from './huiAssets'

type ClipEntry = { blob: Promise<Blob>; controller?: AbortController; consumers: number }
const clips = new Map<string, ClipEntry>()

export function forgetClip(src: string) {
  if (!clips.get(src)?.controller) clips.delete(src)
}

function fetchClip(src: string): ClipEntry {
  const controller = new AbortController()
  const entry: ClipEntry = {
    controller, consumers: 0,
    blob: fetch(src, { signal: controller.signal }).then(response => {
      if (!response.ok) throw new Error(`Could not load ${src}`)
      return response.blob()
    }).catch((error: unknown) => {
      if (clips.get(src) === entry) clips.delete(src)
      throw error
    }).finally(() => { entry.controller = undefined }),
  }
  clips.set(src, entry)
  return entry
}

export function acquireClip(src: string) {
  const entry = clips.get(src) ?? fetchClip(src)
  entry.consumers++
  let released = false
  function release() {
    if (released) return
    released = true
    entry.consumers--
    if (entry.consumers || !entry.controller) return
    // A StrictMode remount or the next gesture can take over this same request.
    queueMicrotask(() => {
      if (entry.consumers || !entry.controller || clips.get(src) !== entry) return
      clips.delete(src)
      entry.controller.abort()
    })
  }
  return { blob: entry.blob, release }
}

export function loadClip(src: string) {
  const clip = acquireClip(src)
  return clip.blob.finally(clip.release)
}

export function usePrepareHuiBeat(enabled: boolean) {
  useEffect(() => {
    const clip = huiAssets.gestures.beat
    if (!enabled || !clip) return
    const prepare = () => {
      if (!document.hidden) void loadClip(clip.src).catch(() => {})
    }
    prepare()
    document.addEventListener('visibilitychange', prepare)
    return () => document.removeEventListener('visibilitychange', prepare)
  }, [enabled])
}
