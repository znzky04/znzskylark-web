import { useEffect, useEffectEvent } from 'react'
import { useAudioRuntime } from './audioRuntime'
import { radioBookmarkChanged, radioBookmarkJump, readRadioBookmark } from './radioBookmarks'

// Remounting the pet or revisiting a track during this page visit keeps its reaction history.
const heard = new Set<string>()

export function useRadioBookmarkCue(onCue: () => boolean) {
  const { mediaRef, track } = useAudioRuntime()
  const reactToCue = useEffectEvent(onCue)

  useEffect(() => {
    const media = mediaRef.current
    if (!media || heard.has(track.src)) return
    const src = new URL(track.src, document.baseURI).href
    const fallback = track.bookmark.at > 0 || track.bookmark.note ? track.bookmark.at : undefined
    let cue: number | undefined
    let previous = media.currentTime
    let opening = (media.currentSrc !== src || previous === 0) && !media.seeking

    const resync = () => {
      previous = media.currentTime
      if (previous > 0) opening = false
    }
    const refresh = () => {
      const next = readRadioBookmark(track.src, track.duration)?.at ?? fallback
      if (cue === next) return
      cue = next
      resync()
    }
    const skipJump = () => {
      opening = false
      resync()
    }
    const sample = () => {
      const now = media.currentTime
      if (document.hidden || media.paused || media.seeking || media.currentSrc !== src) {
        resync()
        return
      }
      const crossed = cue === 0 ? opening && now > 0 : cue !== undefined && previous < cue && now >= cue
      previous = now
      if (now > 0) opening = false
      if (crossed && !heard.has(track.src) && reactToCue()) heard.add(track.src)
    }

    refresh()
    const controller = new AbortController()
    const options = { signal: controller.signal }
    media.addEventListener('timeupdate', sample, options)
    media.addEventListener('pause', resync, options)
    media.addEventListener('emptied', resync, options)
    media.addEventListener('seeking', skipJump, options)
    media.addEventListener('seeked', skipJump, options)
    media.addEventListener(radioBookmarkJump, skipJump, options)
    document.addEventListener('visibilitychange', resync, options)
    window.addEventListener(radioBookmarkChanged, refresh, options)
    window.addEventListener('storage', refresh, options)
    return () => controller.abort()
  }, [mediaRef, track])
}
