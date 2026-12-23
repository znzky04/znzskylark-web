import { useEffect, useEffectEvent, useRef } from 'react'
import { huiAssets } from './huiAssets'
import { forgetClip, loadClip } from './huiClipCache'
import './hui-farewell.css'

export function HuiDeparture({ onFinish }: { onFinish: () => void }) {
  const art = useRef<HTMLImageElement>(null)
  const stage = useRef<HTMLSpanElement>(null)
  const finish = useEffectEvent(onFinish)
  useEffect(() => {
    const img = art.current!
    const scene = stage.current!
    const clip = huiAssets.farewell ?? huiAssets.gestures.bow
    let waiting = true
    let url: string | undefined
    let timer: number
    const end = () => finish()
    function start(take: 'painted' | 'nod', bowMs: number) {
      waiting = false
      window.clearTimeout(timer)
      scene.style.setProperty('--bow-time', bowMs + 'ms')
      scene.dataset.take = take
      // The ring closes 1.24s after the greeting, including its last glimmer.
      timer = window.setTimeout(end, bowMs + 1240)
    }
    function fallback() {
      if (!waiting) return
      img.onload = img.onerror = null
      img.src = huiAssets.standing
      start('nod', 1260)
    }
    timer = window.setTimeout(fallback, 320)
    void loadClip(clip.src).then(blob => {
      if (!waiting) return
      img.onload = () => start('painted', clip.ms)
      img.onerror = () => { forgetClip(clip.src); fallback() }
      url = URL.createObjectURL(blob)
      img.src = url
    }).catch(fallback)
    const onVisibility = () => { if (document.hidden) end() }
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      waiting = false
      document.removeEventListener('visibilitychange', onVisibility)
      window.clearTimeout(timer)
      img.onload = img.onerror = null
      if (url) URL.revokeObjectURL(url)
    }
  }, [])
  return <span ref={stage} className="web-pet__farewell" aria-hidden="true">
    <span className="hui-farewell__gate"><i /></span>
    <span className="hui-farewell__figure">
      <img ref={art} className="web-pet__sprite" data-hui-state="departure"
        src={huiAssets.standing} alt="" draggable={false} />
    </span>
    <span className="hui-farewell__light"><i /><i /><i /></span>
    <span className="hui-farewell__bye">回见！</span>
  </span>
}
