type Shell = { radius: number; latitude: number; tip: number; axis: number; tint: number }
export type Tilt = { x: number; y: number }

export const shells: Shell[] = [
  { radius: 1, latitude: .235, tip: .76, axis: -.56, tint: 0 },
  { radius: .82, latitude: .275, tip: -.85, axis: .52, tint: 0 },
  { radius: .64, latitude: .31, tip: .74, axis: -.44, tint: 1 },
  { radius: .47, latitude: .35, tip: -.71, axis: -.94, tint: 0 },
  { radius: .30, latitude: .41, tip: .50, axis: .58, tint: 2 },
]

// A long softbox and a second strip light reflected in midnight-blue enamel.
const studio = [
  [0, 28, 31, 64], [.13, 42, 47, 99], [.23, 80, 83, 167],
  [.31, 142, 159, 237], [.345, 209, 222, 250], [.37, 236, 242, 255],
  [.40, 157, 173, 226], [.47, 76, 89, 160], [.53, 37, 46, 104],
  [.57, 30, 37, 81], [.61, 76, 83, 152], [.685, 154, 160, 232],
  [.72, 225, 229, 255], [.742, 246, 245, 255], [.77, 173, 182, 246],
  [.84, 99, 123, 213], [.93, 67, 91, 183], [1, 181, 202, 251],
]

export function rgba(r: number, g: number, b: number) {
  return (255 << 24) | (Math.min(255, Math.round(b)) << 16) |
    (Math.min(255, Math.round(g)) << 8) | Math.min(255, Math.round(r))
}

function makeMaterial(tint: number, inside: boolean) {
  const colors = new Uint32Array(512)
  for (let i = 0; i < colors.length; i++) {
    const t = i / (colors.length - 1)
    const end = studio.findIndex(stop => stop[0] >= t)
    const from = studio[Math.max(0, end - 1)], to = studio[end]
    const mix = (t - from[0]) / (to[0] - from[0] || 1)
    let r = from[1] + (to[1] - from[1]) * mix
    let g = from[2] + (to[2] - from[2]) * mix
    let b = from[3] + (to[3] - from[3]) * mix
    if (tint === 1) {
      const blue = b
      b = .49 * blue + .31 * r
      r = .90 * blue + .19 * r
      g = .61 * g + .30 * r
    } else if (tint === 2) {
      const blue = b
      b = .72 * b + .24 * g
      r = .52 * r + .52 * blue
      g = .61 * g + .42 * blue
    }
    colors[i] = inside ? rgba(r * .66 + 9, g * .69 + 10, b * .78 + 7) : rgba(r, g, b)
  }
  return colors
}
export const finishes = [0, 1, 2].map(tint => ({
  front: makeMaterial(tint, false), back: makeMaterial(tint, true),
}))

export function getIrisPose(phase: number, fold: number, tilt: Tilt) {
  return shells.map((shell, i) => {
    const rhythm = phase * (.71 + i * .12)
    const openTip = shell.tip + Math.sin(rhythm + i * 1.37) * .46
    const tip = openTip * (1 - fold) + (.55 + .08 * i + .10 * Math.sin(rhythm)) * fold + tilt.y * .29
    const openAxis = shell.axis + Math.sin(phase * .53 + i) * .37
    const axis = openAxis * (1 - fold) + (-.62 + .15 * Math.sin(rhythm + i)) * fold + tilt.x * .31
    const spread = (1 - fold) * (i - 1.6) * .055
    const latitude = shell.latitude + fold * (.12 + .029 * i)
    return {
      radius: shell.radius, tint: shell.tint, tip, axis, latitude,
      nx: Math.sin(axis) * Math.sin(tip), ny: -Math.cos(axis) * Math.sin(tip), nz: Math.cos(tip),
      dx: spread * Math.cos(.37 * phase), dy: -spread * .54, dz: spread * .85,
      span: Math.sin(latitude), bevel: .012 / shell.radius,
    }
  })
}
export type IrisPose = ReturnType<typeof getIrisPose>

export function irisLight(phase: number) {
  const x = .20 + .15 * Math.sin(phase * .78), y = -.84
  return { x, y, z: Math.sqrt(1 - x * x - y * y) }
}
