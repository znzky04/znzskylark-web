import { finishes, getIrisPose, irisLight, rgba, type IrisPose, type Tilt } from './irisGeometry'

type Frame = {
  canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; image: ImageData
  pixels: Uint32Array; ids: Uint8Array
}
const frames = new WeakMap<CanvasRenderingContext2D, Frame>()
function getFrame(ctx: CanvasRenderingContext2D, side: number) {
  const old = frames.get(ctx)
  if (old?.image.width === side) return old
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = side
  const buffer = canvas.getContext('2d')
  if (!buffer) return
  const image = buffer.createImageData(side, side)
  const frame = {
    canvas, ctx: buffer, image, pixels: new Uint32Array(image.data.buffer), ids: new Uint8Array(side * side),
  }
  frames.set(ctx, frame)
  return frame
}

// The upper byte identifies the visible surface. Adjacent samples with
// different IDs mark outline, overlap and inside/outside transitions equally.
function sample(x: number, y: number, pose: IrisPose, light: ReturnType<typeof irisLight>) {
  let nearest = -2, id = 0, color = 0
  for (let i = 0; i < pose.length; i++) {
    const s = pose[i]
    const px = (x - s.dx) / s.radius, py = (y - s.dy) / s.radius
    const squared = 1 - px * px - py * py
    if (squared <= 0) continue
    let z = Math.sqrt(squared)
    const belt = s.nx * px + s.ny * py
    let latitude = Math.abs(belt + s.nz * z)
    if (latitude > s.span) {
      z = -z
      latitude = Math.abs(belt + s.nz * z)
      if (latitude > s.span) continue
    }
    const depth = z * s.radius + s.dz
    if (depth <= nearest) continue
    nearest = depth
    id = i * 2 + (z > 0 ? 1 : 2)
    const reflection = 2 * z * (light.x * px + light.y * py + light.z * z) - light.z
    const shade = Math.min(511, Math.max(0, Math.round((.5 + .498 * reflection) * 511)))
    const finish = finishes[s.tint]
    color = (z > 0 ? finish.front : finish.back)[shade]
    const rim = s.span - latitude
    if (rim < s.bevel) {
      const facing = Math.max(0, -.46 * px + .70 * py + .29 * z)
      const weight = (1 - rim / s.bevel) * (.27 + .66 * facing)
      const r = color & 255, g = (color >>> 8) & 255, b = (color >>> 16) & 255
      color = rgba(r + (247 - r) * weight, g + (245 - g) * weight, b + (255 - b) * weight)
    }
  }
  return (color & 0xffffff) | (id << 24)
}

export function drawIris(
  ctx: CanvasRenderingContext2D, width: number, height: number,
  phase: number, fold: number, tilt: Tilt,
) {
  ctx.clearRect(0, 0, width, height)
  const extent = Math.min(width * 1.03, height)
  const side = Math.max(4, Math.min(1080, Math.round(extent * ctx.canvas.width / width)))
  const frame = getFrame(ctx, side)
  if (!frame) return
  const pose = getIrisPose(phase, fold, tilt), light = irisLight(phase)
  const scale = side * .424
  const { pixels, ids } = frame
  for (let row = 0; row < side; row++) {
    const y = (side * .49 - row - .5) / scale
    for (let col = 0; col < side; col++) {
      const p = row * side + col
      const hit = sample((col + .5 - side * .5) / scale, y, pose, light)
      ids[p] = hit >>> 24
      pixels[p] = hit ? hit | 0xff000000 : 0
    }
  }
  // A 4×4 box filter only at a change of surface keeps reflections crisp
  // while preserving partial coverage at all visible boundaries.
  for (let row = 1; row < side - 1; row++) {
    const top = (side * .49 - row) / scale
    for (let col = 1; col < side - 1; col++) {
      const p = row * side + col, id = ids[p]
      if (id === ids[p - 1] && id === ids[p + 1] && id === ids[p - side] && id === ids[p + side]) continue
      const left = (col - side * .5) / scale
      let r = 0, g = 0, b = 0, count = 0
      for (let sy = 0; sy < 4; sy++) {
        for (let sx = 0; sx < 4; sx++) {
          const hit = sample(left + (sx + .5) / (4 * scale), top - (sy + .5) / (4 * scale), pose, light)
          if (hit) {
            r += hit & 255
            g += (hit >>> 8) & 255
            b += (hit >>> 16) & 255
            count++
          }
        }
      }
      pixels[p] = count ? (rgba(r / count, g / count, b / count) & 0xffffff) | (Math.round(count * 255 / 16) << 24) : 0
    }
  }
  frame.ctx.putImageData(frame.image, 0, 0)
  ctx.drawImage(frame.canvas, (width - extent) * .5, (height - extent) * .5, extent, extent)
}
