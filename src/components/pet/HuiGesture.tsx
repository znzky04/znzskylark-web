import { useEffect, useRef, useState } from 'react'
import { huiAssets, type Gesture } from './huiAssets'
import { acquireClip, forgetClip } from './huiClipCache'

type GestureProps = { action: Exclude<Gesture, 'peek'>; onStart: () => void; onFinish: (success: boolean) => void }

export function HuiGesture({ action, onStart, onFinish }: GestureProps) {
  const [fallback, setFallback] = useState(false)
  const source = huiAssets.gestures[action]?.video
  if (!source || fallback) return <ImageGesture action={action} onStart={onStart} onFinish={onFinish} />

  return <video className="web-pet__sprite" data-hui-state={action} data-from-standing
    src={source} muted playsInline preload="auto" poster={huiAssets.standing} aria-hidden="true"
    onLoadedData={event => {
      const video = event.currentTarget
      // Some decoders can play VP9 while discarding alpha. The upper left
      // corner of every full-body clip is transparent even at its widest pose.
      const probe = document.createElement('canvas')
      probe.width = probe.height = 1
      const context = probe.getContext('2d')
      try {
        if (!context) { setFallback(true); return }
        context.drawImage(video, 0, 0, 1, 1, 0, 0, 1, 1)
        if (context.getImageData(0, 0, 1, 1).data[3] > 0) { setFallback(true); return }
        void video.play().catch(() => setFallback(true))
      } catch { setFallback(true) }
    }}
    onPlaying={event => { event.currentTarget.dataset.playing = 'true'; onStart() }}
    onEnded={() => onFinish(true)} onError={() => setFallback(true)} />
}

function ImageGesture({ action, onStart, onFinish }: GestureProps) {
  const sprite = useRef<HTMLImageElement>(null)

  useEffect(() => {
    const image = sprite.current
    if (!image) return
    const clip = huiAssets.gestures[action]
    if (!clip) { onFinish(false); return }
    let disposed = false
    let url: string | undefined
    let timer: number | undefined
    let flight: Animation | undefined
    image.onload = () => {
      if (action === 'jump') {
        const offset = image.parentElement!.getBoundingClientRect().width
        flight = image.animate(
          [{ transform: `translateX(${offset}px)` }, { transform: 'translateX(0)' }],
          { duration: 480, easing: 'cubic-bezier(.32,0,.48,1)' },
        )
      }
      image.dataset.playing = 'true'
      onStart()
      timer = window.setTimeout(() => onFinish(true), clip.ms)
    }
    image.onerror = () => {
      forgetClip(clip.src)
      onFinish(false)
    }

    // An independent playback URL lets repeated one-shot gestures start on frame one.
    const playback = acquireClip(clip.src)
    void playback.blob.then(blob => {
      if (disposed) return
      url = URL.createObjectURL(blob)
      image.src = url
    }).catch(() => { if (!disposed) onFinish(false) })
    return () => {
      disposed = true
      playback.release()
      image.onload = null
      image.onerror = null
      window.clearTimeout(timer)
      flight?.cancel()
      if (url) URL.revokeObjectURL(url)
    }
  }, [action, onStart, onFinish])

  return <img className="web-pet__sprite" ref={sprite} data-hui-state={action}
    data-from-standing={action !== 'jump' || undefined} alt="" draggable={false} />
}
