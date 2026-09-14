import { lazy, Suspense, useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import { ArrowDown } from 'lucide-react'
import { nowSignals } from '../../../content/home'
import { profile } from '../../../content/profile'
import { useAudioRuntime } from '../../audio/audioRuntime'
import { HeroWordmark } from '../HeroWordmark'
import { NowRibbon } from './NowRibbon'

gsap.registerPlugin(useGSAP)

const WorldCanvas = lazy(() => import('../WorldCanvas'))
function canUseWebGL() {
  try {
    const canvas = document.createElement('canvas')
    return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'))
  } catch {
    return false
  }
}

export function HeroSection({ entered }: { entered: boolean }) {
  const heroRef = useRef<HTMLElement | null>(null)
  const lightTideRef = useRef<HTMLDivElement | null>(null)
  const [activeNowIndex, setActiveNowIndex] = useState(0)
  const [showWorldCanvas, setShowWorldCanvas] = useState(false)
  const { levelRef } = useAudioRuntime()

  useEffect(() => {
    const media = window.matchMedia('(min-width: 900px) and (prefers-reduced-motion: no-preference)')
    const update = () => setShowWorldCanvas(media.matches && canUseWebGL())
    update()
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])

  useEffect(() => {
    const interval = window.setInterval(() => {
      setActiveNowIndex((current) => (current + 1) % nowSignals.length)
    }, 5200)
    return () => window.clearInterval(interval)
  }, [])

  useEffect(() => {
    let frame = 0
    const render = () => {
      lightTideRef.current?.style.setProperty('--audio-level', levelRef.current.toFixed(3))
      frame = window.requestAnimationFrame(render)
    }
    frame = window.requestAnimationFrame(render)
    return () => window.cancelAnimationFrame(frame)
  }, [levelRef])

  useGSAP(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const targets = '.hero-scene__eyeline, .hero-wordmark, .hero-scene__identity, .now-constellation, .hero-scene__descent'

    if (reducedMotion) {
      gsap.set(targets, { clearProps: 'all' })
      return
    }

    gsap.set('.hero-scene__backdrop', { scale: 1.08, autoAlpha: 0 })
    gsap.set('.hero-scene__eyeline, .hero-wordmark, .hero-scene__identity, .now-constellation, .hero-scene__descent', { autoAlpha: 0, y: 34 })
    gsap.set('.hero-scene__canvas', { autoAlpha: 0, scale: 0.72, rotation: -8 })

    if (!entered) return

    gsap.timeline({ defaults: { ease: 'power3.out' } })
      .to('.hero-scene__backdrop', { autoAlpha: 1, scale: 1, duration: 1.45 })
      .to('.hero-scene__eyeline', { autoAlpha: 1, y: 0, duration: 0.5 }, '-=0.9')
      .to('.hero-wordmark', { autoAlpha: 1, y: 0, duration: 1.05 }, '-=0.42')
      .to('.hero-scene__canvas', { autoAlpha: 1, scale: 1, rotation: 0, duration: 1.1 }, '-=0.94')
      .to('.hero-scene__identity, .now-constellation', { autoAlpha: 1, y: 0, duration: 0.72, stagger: 0.12 }, '-=0.52')
      .to('.hero-scene__descent', { autoAlpha: 1, y: 0, duration: 0.55 }, '-=0.28')
  }, { scope: heroRef, dependencies: [entered] })

  const handlePointerMove = (event: PointerEvent<HTMLElement>) => {
    if (event.pointerType !== 'mouse') return
    const rect = event.currentTarget.getBoundingClientRect()
    const x = (event.clientX - rect.left) / rect.width
    const y = (event.clientY - rect.top) / rect.height
    event.currentTarget.style.setProperty('--pointer-x', `${(x - 0.5) * 2}`)
    event.currentTarget.style.setProperty('--pointer-y', `${(y - 0.5) * 2}`)
    setActiveNowIndex(Math.min(nowSignals.length - 1, Math.floor(x * nowSignals.length)))
  }

  return (
    <section
      ref={heroRef}
      className="hero-scene"
      onPointerMove={handlePointerMove}
      style={{ '--pointer-x': '0', '--pointer-y': '0' } as CSSProperties}
    >
      <div className="hero-scene__backdrop" aria-hidden="true">
        <div className="alche-light-field">
          <div className="alche-rotating-letter">Z</div>
        </div>
        <div className="alche-spectrum-field" />
        <div className="alche-noise-veil" />
      </div>
      <div className="hero-scene__atmosphere" aria-hidden="true" />
      <div ref={lightTideRef} className="hero-scene__light-tide" aria-hidden="true" />

      <div className="hero-scene__copy">
        <p className="hero-scene__eyeline">ZHOU ENZE · PORTFOLIO 2026</p>
        <HeroWordmark />
        <div className="hero-scene__identity">
          <strong>{profile.name}</strong>
          <span>{profile.focus.join(' / ')}</span>
        </div>
      </div>

      <div className="hero-scene__signal">
        {showWorldCanvas ? (
          <div className="hero-scene__canvas" aria-hidden="true">
            <Suspense fallback={<div className="hero-scene__canvas-fallback" />}>
              <WorldCanvas />
            </Suspense>
          </div>
        ) : (
          <div className="hero-scene__static-orbit" aria-hidden="true"><span /><span /><span /></div>
        )}
        <NowRibbon activeIndex={activeNowIndex} onSelect={setActiveNowIndex} />
      </div>

      <a className="hero-scene__descent" href="#profile" aria-label="前往个人档案" data-magnetic>
        <span>SCROLL</span>
        <ArrowDown size={18} aria-hidden="true" />
      </a>
    </section>
  )
}
