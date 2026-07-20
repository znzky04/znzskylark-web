import { useEffect, useRef } from 'react'
import { Camera, Mesh, Plane, Program, Renderer, Texture, Transform } from 'ogl'
import type { OGLRenderingContext } from 'ogl'

export type CircularGalleryItem = {
  image: string
  text: string
}

type CircularGalleryProps = {
  items: CircularGalleryItem[]
  bend?: number
  borderRadius?: number
  scrollSpeed?: number
  scrollEase?: number
}

type ScrollState = {
  current: number
  target: number
  last: number
  ease: number
}

type GalleryMediaParams = {
  geometry: Plane
  gl: OGLRenderingContext
  image: string
  index: number
  length: number
  scene: Transform
  screen: { width: number; height: number }
  viewport: { width: number; height: number }
  bend: number
  borderRadius: number
}

type GalleryOptions = Required<Pick<CircularGalleryProps, 'items' | 'bend' | 'borderRadius' | 'scrollSpeed' | 'scrollEase'>>

const vertex = `
  precision highp float;
  attribute vec3 position;
  attribute vec2 uv;
  uniform mat4 modelViewMatrix;
  uniform mat4 projectionMatrix;
  uniform float uTime;
  uniform float uSpeed;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec3 p = position;
    p.z = (sin(p.x * 4.0 + uTime) + cos(p.y * 2.0 + uTime)) * (0.035 + abs(uSpeed) * 0.18);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`

const fragment = `
  precision highp float;
  uniform vec2 uImageSizes;
  uniform vec2 uPlaneSizes;
  uniform sampler2D tMap;
  uniform float uBorderRadius;
  varying vec2 vUv;

  float roundedBoxSDF(vec2 p, vec2 b, float r) {
    vec2 d = abs(p) - b;
    return length(max(d, vec2(0.0))) + min(max(d.x, d.y), 0.0) - r;
  }

  void main() {
    vec2 ratio = vec2(
      min((uPlaneSizes.x / uPlaneSizes.y) / (uImageSizes.x / uImageSizes.y), 1.0),
      min((uPlaneSizes.y / uPlaneSizes.x) / (uImageSizes.y / uImageSizes.x), 1.0)
    );
    vec2 uv = vec2(
      vUv.x * ratio.x + (1.0 - ratio.x) * 0.5,
      vUv.y * ratio.y + (1.0 - ratio.y) * 0.5
    );
    vec4 color = texture2D(tMap, uv);
    float d = roundedBoxSDF(vUv - 0.5, vec2(0.5 - uBorderRadius), uBorderRadius);
    float alpha = 1.0 - smoothstep(-0.002, 0.002, d);
    gl_FragColor = vec4(color.rgb, color.a * alpha);
  }
`

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t
}

class GalleryMedia {
  extra = 0
  width = 0
  widthTotal = 0
  x = 0
  private plane: Mesh
  private program: Program
  private speed = 0
  private params: GalleryMediaParams

  constructor(params: GalleryMediaParams) {
    this.params = params
    const texture = new Texture(params.gl, { generateMipmaps: true })
    this.program = new Program(params.gl, {
      depthTest: false,
      depthWrite: false,
      transparent: true,
      vertex,
      fragment,
      uniforms: {
        tMap: { value: texture },
        uPlaneSizes: { value: [0, 0] },
        uImageSizes: { value: [1, 1] },
        uSpeed: { value: 0 },
        uTime: { value: 100 * Math.random() },
        uBorderRadius: { value: params.borderRadius },
      },
    })

    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => {
      texture.image = img
      this.program.uniforms.uImageSizes.value = [img.naturalWidth, img.naturalHeight]
    }
    img.src = params.image

    this.plane = new Mesh(params.gl, {
      geometry: params.geometry,
      program: this.program,
    })
    this.plane.setParent(params.scene)
    this.onResize(params.screen, params.viewport)
  }

  onResize(screen: { width: number; height: number }, viewport: { width: number; height: number }) {
    this.params.screen = screen
    this.params.viewport = viewport
    const scale = screen.height / 980
    this.plane.scale.y = (viewport.height * (560 * scale)) / screen.height
    this.plane.scale.x = (viewport.width * (820 * scale)) / screen.width
    this.program.uniforms.uPlaneSizes.value = [this.plane.scale.x, this.plane.scale.y]
    this.width = this.plane.scale.x + 1.25
    this.widthTotal = this.width * this.params.length
    this.x = this.width * this.params.index
  }

  update(scroll: ScrollState, direction: 'left' | 'right') {
    this.plane.position.x = this.x - scroll.current - this.extra

    const x = this.plane.position.x
    const halfViewport = this.params.viewport.width / 2
    const bend = this.params.bend

    if (bend === 0) {
      this.plane.position.y = 0
      this.plane.rotation.z = 0
    } else {
      const bendAbs = Math.abs(bend)
      const radius = (halfViewport * halfViewport + bendAbs * bendAbs) / (2 * bendAbs)
      const effectiveX = Math.min(Math.abs(x), halfViewport)
      const arc = radius - Math.sqrt(radius * radius - effectiveX * effectiveX)
      this.plane.position.y = bend > 0 ? -arc : arc
      this.plane.rotation.z = (bend > 0 ? -1 : 1) * Math.sign(x) * Math.asin(effectiveX / radius)
    }

    this.speed = scroll.current - scroll.last
    this.program.uniforms.uTime.value += 0.035
    this.program.uniforms.uSpeed.value = this.speed

    const planeOffset = this.plane.scale.x / 2
    const viewportOffset = this.params.viewport.width / 2
    const isBefore = this.plane.position.x + planeOffset < -viewportOffset
    const isAfter = this.plane.position.x - planeOffset > viewportOffset

    if (direction === 'right' && isBefore) this.extra -= this.widthTotal
    if (direction === 'left' && isAfter) this.extra += this.widthTotal
  }
}

class GalleryApp {
  private renderer: Renderer
  private gl: OGLRenderingContext
  private camera: Camera
  private scene = new Transform()
  private geometry: Plane
  private medias: GalleryMedia[] = []
  private raf = 0
  private screen = { width: 1, height: 1 }
  private viewport = { width: 1, height: 1 }
  private isDown = false
  private start = 0
  private scroll = { ease: 0.045, current: 0, target: 0, last: 0 }
  private scrollStart = 0
  private checkTimer = 0
  private container: HTMLDivElement
  private options: GalleryOptions

  constructor(container: HTMLDivElement, options: GalleryOptions) {
    this.container = container
    this.options = options
    this.scroll.ease = options.scrollEase
    this.renderer = new Renderer({ alpha: true, antialias: true, dpr: Math.min(window.devicePixelRatio || 1, 2) })
    this.gl = this.renderer.gl
    this.gl.clearColor(0, 0, 0, 0)
    this.container.appendChild(this.gl.canvas)

    this.camera = new Camera(this.gl)
    this.camera.fov = 45
    this.camera.position.z = 20
    this.geometry = new Plane(this.gl, { heightSegments: 34, widthSegments: 60 })

    this.onResize()
    this.createMedias()
    this.addEvents()
    this.update()
  }

  private createMedias() {
    const galleryItems = [...this.options.items, ...this.options.items]
    this.medias = galleryItems.map(
      (item, index) =>
        new GalleryMedia({
          geometry: this.geometry,
          gl: this.gl,
          image: item.image,
          index,
          length: galleryItems.length,
          scene: this.scene,
          screen: this.screen,
          viewport: this.viewport,
          bend: this.options.bend,
          borderRadius: this.options.borderRadius,
        }),
    )
  }

  private check = () => {
    if (!this.medias[0]) return
    const width = this.medias[0].width
    const itemIndex = Math.round(Math.abs(this.scroll.target) / width)
    const item = width * itemIndex
    this.scroll.target = this.scroll.target < 0 ? -item : item
  }

  private scheduleCheck() {
    window.clearTimeout(this.checkTimer)
    this.checkTimer = window.setTimeout(this.check, 160)
  }

  private onResize = () => {
    this.screen = {
      width: this.container.clientWidth,
      height: this.container.clientHeight,
    }
    this.renderer.setSize(this.screen.width, this.screen.height)
    this.camera.perspective({ aspect: this.screen.width / this.screen.height })

    const fov = (this.camera.fov * Math.PI) / 180
    const height = 2 * Math.tan(fov / 2) * this.camera.position.z
    this.viewport = { width: height * this.camera.aspect, height }
    this.medias.forEach((media) => media.onResize(this.screen, this.viewport))
  }

  private onWheel = (event: WheelEvent) => {
    event.preventDefault()
    const delta = event.deltaY || event.deltaX
    this.scroll.target += (delta > 0 ? this.options.scrollSpeed : -this.options.scrollSpeed) * 0.22
    this.scheduleCheck()
  }

  private onPointerDown = (event: PointerEvent) => {
    this.isDown = true
    this.start = event.clientX
    this.scrollStart = this.scroll.current
    this.container.setPointerCapture(event.pointerId)
  }

  private onPointerMove = (event: PointerEvent) => {
    if (!this.isDown) return
    const distance = (this.start - event.clientX) * (this.options.scrollSpeed * 0.018)
    this.scroll.target = this.scrollStart + distance
  }

  private onPointerUp = (event: PointerEvent) => {
    this.isDown = false
    if (this.container.hasPointerCapture(event.pointerId)) this.container.releasePointerCapture(event.pointerId)
    this.check()
  }

  private onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    event.preventDefault()
    this.scroll.target += event.key === 'ArrowRight' ? this.options.scrollSpeed * 1.4 : -this.options.scrollSpeed * 1.4
    this.scheduleCheck()
  }

  private addEvents() {
    window.addEventListener('resize', this.onResize)
    this.container.addEventListener('wheel', this.onWheel, { passive: false })
    this.container.addEventListener('pointerdown', this.onPointerDown)
    this.container.addEventListener('pointermove', this.onPointerMove)
    this.container.addEventListener('pointerup', this.onPointerUp)
    this.container.addEventListener('pointercancel', this.onPointerUp)
    this.container.addEventListener('keydown', this.onKeyDown)
  }

  private update = () => {
    this.scroll.current = lerp(this.scroll.current, this.scroll.target, this.scroll.ease)
    const direction = this.scroll.current > this.scroll.last ? 'right' : 'left'
    this.medias.forEach((media) => media.update(this.scroll, direction))
    this.renderer.render({ scene: this.scene, camera: this.camera })
    this.scroll.last = this.scroll.current
    this.raf = window.requestAnimationFrame(this.update)
  }

  destroy() {
    window.cancelAnimationFrame(this.raf)
    window.clearTimeout(this.checkTimer)
    window.removeEventListener('resize', this.onResize)
    this.container.removeEventListener('wheel', this.onWheel)
    this.container.removeEventListener('pointerdown', this.onPointerDown)
    this.container.removeEventListener('pointermove', this.onPointerMove)
    this.container.removeEventListener('pointerup', this.onPointerUp)
    this.container.removeEventListener('pointercancel', this.onPointerUp)
    this.container.removeEventListener('keydown', this.onKeyDown)
    this.renderer.gl.canvas.remove()
  }
}

export function CircularGallery({
  items,
  bend = 2.4,
  borderRadius = 0.065,
  scrollSpeed = 2,
  scrollEase = 0.045,
}: CircularGalleryProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!containerRef.current) return

    const app = new GalleryApp(containerRef.current, {
      items,
      bend,
      borderRadius,
      scrollSpeed,
      scrollEase,
    })

    return () => app.destroy()
  }, [items, bend, borderRadius, scrollSpeed, scrollEase])

  return (
    <div
      ref={containerRef}
      className="circular-gallery"
      tabIndex={0}
      role="region"
      aria-label="Project circular gallery. Drag, scroll, or use left and right arrow keys."
    />
  )
}
