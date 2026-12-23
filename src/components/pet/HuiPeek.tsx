import { useEffect, useRef } from 'react'
import { huiAssets } from './huiAssets'
import { acquireClip } from './huiClipCache'

const atlas = '/assets/hui/standing-v2/peek-frames.webp'
const width = 224
const height = 299
// Frame 16 is the fully visible portrait. The last transparent frame is omitted.
const holds = [90, ...Array<number>(13).fill(30), 172, 208, 190, ...Array<number>(13).fill(30)]

export function HuiPeek({ onFinish }: { onFinish: (jumpReady: boolean) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const surface = canvas.current!
    const context = surface.getContext('2d')
    const sheet = acquireClip(atlas)
    const jump = acquireClip(huiAssets.gestures.jump.src)
    let stopped = false
    let jumpReady = false
    let timer = 0
    let bitmap: ImageBitmap | undefined
    function finish(ready: boolean) {
      if (stopped) return
      stopped = true
      onFinish(ready)
    }
    const deadline = window.setTimeout(() => {
      if (!jumpReady || !bitmap) finish(jumpReady)
    }, 8_000)
    const loaded = jump.blob.then(() => { jumpReady = true }, () => finish(false))
    function show(frame: number) {
      if (stopped || !bitmap || !context) return
      context.clearRect(0, 0, width, height)
      context.drawImage(bitmap, frame % 8 * width, Math.floor(frame / 8) * height,
        width, height, 0, 0, width, height)
      if (frame === 1) surface.dataset.playing = 'true'
      timer = window.setTimeout(() => {
        if (frame === 16) void loaded.then(() => show(17))
        else if (frame === holds.length - 1) finish(true)
        else show(frame + 1)
      }, holds[frame])
    }
    void sheet.blob.then(blob => createImageBitmap(blob)).then(decoded => {
      if (stopped) { decoded.close(); return }
      bitmap = decoded
      if (context) show(0)
      else finish(jumpReady)
    }).catch(() => finish(jumpReady))

    return () => {
      stopped = true
      window.clearTimeout(timer)
      window.clearTimeout(deadline)
      bitmap?.close()
      sheet.release()
      jump.release()
    }
  }, [onFinish])

  return <canvas className="web-pet__sprite" data-hui-state="peek"
    ref={canvas} width={width} height={height} aria-hidden="true" />
}
