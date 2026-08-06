import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { motion, useMotionValue, useSpring, useTransform } from 'motion/react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import { Gamepad2, Headphones, Sparkles } from 'lucide-react'
import { siteConfig } from '../../../content/site'
import { nowSignals } from '../../../content/home'
import { NowRibbon } from './NowRibbon'

gsap.registerPlugin(useGSAP)

const signalNodes = [
  { label: 'Game Dev', icon: Gamepad2, color: 'var(--mint)', className: 'orbit-node-game' },
  { label: 'Audio', icon: Headphones, color: 'var(--gold)', className: 'orbit-node-audio' },
  { label: 'AI', icon: Sparkles, color: 'var(--rose)', className: 'orbit-node-ai' },
]

export function HeroSection() {
  const heroRef = useRef<HTMLElement | null>(null)
  const pointerX = useMotionValue(0)
  const pointerY = useMotionValue(0)
  const smoothX = useSpring(pointerX, { stiffness: 70, damping: 26, mass: 0.6 })
  const smoothY = useSpring(pointerY, { stiffness: 70, damping: 26, mass: 0.6 })
  const wordX = useTransform(smoothX, [-0.5, 0.5], [-12, 12])
  const wordY = useTransform(smoothY, [-0.5, 0.5], [-8, 8])
  const orbitX = useTransform(smoothX, [-0.5, 0.5], [22, -22])
  const orbitY = useTransform(smoothY, [-0.5, 0.5], [14, -14])
  const [autoNowIndex, setAutoNowIndex] = useState(0)
  const [pointerNowIndex, setPointerNowIndex] = useState<number | null>(null)
  const pointerResetRef = useRef<number | null>(null)
  const pointerIndexRef = useRef<number | null>(null)

  useEffect(() => {
    const interval = window.setInterval(() => {
      setAutoNowIndex((index) => (index + 1) % nowSignals.length)
    }, 3600)

    return () => {
      window.clearInterval(interval)
      if (pointerResetRef.current) window.clearTimeout(pointerResetRef.current)
    }
  }, [])

  useGSAP(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const timeline = gsap.timeline({ defaults: { ease: 'power3.out' } })
    timeline
      .fromTo('.hero-gsap-grid', { autoAlpha: 0, scale: 1.07 }, { autoAlpha: 0.3, scale: 1, duration: 1.1 })
      .fromTo('.hero-gsap-word', { autoAlpha: 0, y: 76, rotation: -1.5 }, { autoAlpha: 1, y: 0, rotation: 0, duration: 1.05 }, '-=0.75')
      .fromTo('.hero-gsap-orbit', { autoAlpha: 0, y: 44, scale: 0.78, rotation: -5 }, { autoAlpha: 1, y: 0, scale: 1, rotation: 0, duration: 1 }, '-=0.72')
      .fromTo('.hero-gsap-node', { autoAlpha: 0, y: 18, scale: 0.86 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.58, stagger: 0.1 }, '-=0.48')
      .fromTo('.hero-gsap-now', { autoAlpha: 0, x: -26 }, { autoAlpha: 1, x: 0, duration: 0.68 }, '-=0.38')
  }, { scope: heroRef })

  const handlePointerMove = (event: PointerEvent<HTMLElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    pointerX.set((event.clientX - rect.left) / rect.width - 0.5)
    pointerY.set((event.clientY - rect.top) / rect.height - 0.5)

    const nextIndex = Math.min(nowSignals.length - 1, Math.max(0, Math.floor(((event.clientX - rect.left) / rect.width) * nowSignals.length)))
    if (pointerIndexRef.current !== nextIndex) {
      pointerIndexRef.current = nextIndex
      setPointerNowIndex(nextIndex)
    }

    if (pointerResetRef.current) window.clearTimeout(pointerResetRef.current)
    pointerResetRef.current = window.setTimeout(() => {
      pointerIndexRef.current = null
      setPointerNowIndex(null)
    }, 1200)
  }

  return (
    <section ref={heroRef} className="poster-hero relative min-h-[100dvh] overflow-hidden px-5 pt-28" onPointerMove={handlePointerMove}>
      <div className="hero-gsap-grid magic-grid absolute inset-0 opacity-30" />
      <div className="system-noise" />

      <div className="hero-gsap-word poster-word-wrap pointer-events-none absolute left-[5vw] top-[26vh] z-10">
        <motion.div style={{ x: wordX, y: wordY }}>
          <h1 className="sr-only">znzskylark</h1>
          <svg className="poster-stroke-word" viewBox="0 0 1200 260" aria-hidden="true">
            <defs>
              <linearGradient id="poster-word-glass" x1="0" x2="1" y1="0" y2="1">
                <stop offset="0%" stopColor="rgba(255,255,255,0.9)" />
                <stop offset="48%" stopColor="rgba(255,247,232,0.32)" />
                <stop offset="100%" stopColor="rgba(255,211,111,0.54)" />
              </linearGradient>
              <filter id="poster-word-glow" x="-10%" y="-30%" width="120%" height="160%">
                <feGaussianBlur stdDeviation="3" result="blur" />
                <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
              </filter>
            </defs>
            <text className="poster-stroke-word__echo" x="8" y="178">znzskylark</text>
            <text className="poster-stroke-word__line" x="8" y="178">znzskylark</text>
            <text className="poster-stroke-word__fill" x="8" y="178">znzskylark</text>
          </svg>
        </motion.div>
      </div>

      <div className="hero-gsap-orbit absolute right-[8vw] top-[32vh] z-20">
        <motion.div className="interest-orbit" style={{ x: orbitX, y: orbitY }} aria-label="Interests: Game Development, Audio, AI">
          <div className="interest-orbit-ring" />
          <div className="interest-orbit-core animate-slow-spin" />
          <div className="interest-orbit-halo" />
          <AudioWaveCanvas source={siteConfig.backgroundMusic[0].src} />

          {signalNodes.map(({ label, icon: Icon, color, className }) => (
          <motion.div
            key={label}
            whileHover={{ scale: 1.06, y: -4 }}
            transition={{ duration: 0.22 }}
            className={`hero-gsap-node interest-node animate-node-float ${className}`}
          >
            <Icon size={16} style={{ color }} />
            <span>{label}</span>
          </motion.div>
        ))}
        </motion.div>
      </div>

      <div className="hero-gsap-now"><NowRibbon activeIndex={pointerNowIndex ?? autoNowIndex} /></div>
    </section>
  )
}

function AudioWaveCanvas({ source }: { source: string }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    let disposed = false
    let animationFrame = 0
    let waveFrames = createSyntheticWaveFrames(160, 96)
    const context = canvas.getContext('2d')
    if (!context) return

    const resize = () => {
      const size = Math.max(canvas.clientWidth, canvas.clientHeight)
      const ratio = window.devicePixelRatio || 1
      canvas.width = Math.round(size * ratio)
      canvas.height = Math.round(size * ratio)
      context.setTransform(ratio, 0, 0, ratio, 0, 0)
    }

    const draw = (time: number) => {
      const width = canvas.clientWidth
      const height = canvas.clientHeight
      const size = Math.min(width, height)
      const center = size / 2
      const frame = waveFrames[Math.floor(time / 80) % waveFrames.length]

      context.clearRect(0, 0, width, height)
      context.save()
      context.translate(center, center)
      context.rotate(time * 0.00008)

      frame.forEach((value, index) => {
        const angle = (Math.PI * 2 * index) / frame.length
        const radius = size * 0.39
        const amplitude = Math.min(1.4, value * 7.5)
        const lineLength = 8 + amplitude * size * 0.09
        const alpha = 0.25 + Math.min(0.55, amplitude * 0.42)

        context.save()
        context.rotate(angle)
        context.beginPath()
        context.moveTo(0, -radius)
        context.lineTo(0, -radius - lineLength)
        context.lineWidth = 1.35
        context.lineCap = 'round'
        context.strokeStyle = `rgba(255, 247, 232, ${alpha})`
        context.shadowColor = 'rgba(143, 243, 208, 0.42)'
        context.shadowBlur = 8
        context.stroke()
        context.restore()
      })

      context.restore()
      if (!disposed) animationFrame = requestAnimationFrame(draw)
    }

    resize()
    window.addEventListener('resize', resize)
    animationFrame = requestAnimationFrame(draw)

    void loadAudioWaveFrames(source, 0.3, 160).then((frames) => {
      if (!disposed && frames.length > 0) waveFrames = frames
    })

    return () => {
      disposed = true
      cancelAnimationFrame(animationFrame)
      window.removeEventListener('resize', resize)
    }
  }, [source])

  return <canvas ref={canvasRef} className="audio-wave-canvas" aria-hidden="true" />
}

async function loadAudioWaveFrames(source: string, segmentLength: number, points: number) {
  try {
    const response = await fetch(source)
    if (!response.ok) return []

    const arrayBuffer = await response.arrayBuffer()
    const audioWindow = window as Window & typeof globalThis & { webkitAudioContext?: typeof AudioContext }
    const AudioContextCtor = audioWindow.AudioContext || audioWindow.webkitAudioContext
    if (!AudioContextCtor) return []
    const audioContext = new AudioContextCtor()
    const audioBuffer = await audioContext.decodeAudioData(arrayBuffer)
    await audioContext.close()

    const sampleRate = audioBuffer.sampleRate
    const channelData = audioBuffer.getChannelData(0)
    const segments = Math.ceil(audioBuffer.duration / segmentLength)

    return Array.from({ length: segments }, (_, segmentIndex) => {
      const startSample = Math.floor(segmentIndex * segmentLength * sampleRate)
      const endSample = Math.min(Math.floor((segmentIndex + 1) * segmentLength * sampleRate), channelData.length)
      const samplesPerPoint = Math.max(1, Math.floor((endSample - startSample) / points))

      return Array.from({ length: points }, (_, pointIndex) => {
        const pointStart = startSample + pointIndex * samplesPerPoint
        const pointEnd = Math.min(pointStart + samplesPerPoint, endSample)
        let sum = 0
        for (let sample = pointStart; sample < pointEnd; sample += 1) {
          sum += Math.abs(channelData[sample] ?? 0)
        }
        return sum / Math.max(1, pointEnd - pointStart)
      })
    })
  } catch {
    return []
  }
}

function createSyntheticWaveFrames(points: number, frames: number) {
  return Array.from({ length: frames }, (_, frameIndex) =>
    Array.from({ length: points }, (_, pointIndex) => {
      const angle = (Math.PI * 2 * pointIndex) / points
      const phase = frameIndex * 0.14
      return (
        0.05 +
        Math.abs(Math.sin(angle * 3 + phase)) * 0.07 +
        Math.abs(Math.cos(angle * 7 - phase * 1.4)) * 0.045 +
        Math.abs(Math.sin(angle * 13 + phase * 0.7)) * 0.028
      )
    }),
  )
}
