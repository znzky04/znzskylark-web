import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import { Volume2, VolumeX } from 'lucide-react'
import { useAudioRuntime } from '../audio/audioRuntime'

gsap.registerPlugin(useGSAP)

const sessionKey = 'znzskylark:larkhesia-entered'

function hasEnteredThisSession() {
  try {
    return window.sessionStorage.getItem(sessionKey) === '1'
  } catch {
    return false
  }
}

export function BootSequence({ onComplete }: { onComplete: () => void }) {
  const root = useRef<HTMLDivElement | null>(null)
  const [visible, setVisible] = useState(() => !hasEnteredThisSession())
  const [entering, setEntering] = useState(false)
  const { play, pause } = useAudioRuntime()

  useEffect(() => {
    if (!visible) return
    const previousOverflow = document.body.style.overflow
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
    document.body.style.overflow = 'hidden'

    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [visible])

  const { contextSafe } = useGSAP(() => {
    if (!visible) return

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      gsap.set('.boot-sequence__core', { autoAlpha: 1 })
      return
    }

    gsap.timeline({ defaults: { ease: 'power3.out' } })
      .fromTo('.boot-sequence__orbit', { autoAlpha: 0, scale: 0.42, rotation: -38 }, { autoAlpha: 1, scale: 1, rotation: 0, duration: 0.9 })
      .fromTo('.boot-sequence__sigil', { autoAlpha: 0, scale: 0.7 }, { autoAlpha: 1, scale: 1, duration: 0.58 }, '-=0.62')
      .fromTo('.boot-sequence__word span', { autoAlpha: 0, yPercent: 110 }, { autoAlpha: 1, yPercent: 0, duration: 0.72, stagger: 0.045 }, '-=0.38')
      .fromTo('.boot-sequence__subtitle, .boot-sequence__actions', { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: 0.54, stagger: 0.1 }, '-=0.32')
  }, { scope: root, dependencies: [visible] })

  const finish = () => {
    try {
      window.sessionStorage.setItem(sessionKey, '1')
    } catch {
      // The entry still works when storage is unavailable.
    }
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
    onComplete()
    setVisible(false)
  }

  const enter = contextSafe((withSound: boolean) => {
    if (entering) return
    setEntering(true)
    if (withSound) void play().catch(() => undefined)
    else pause()

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      finish()
      return
    }

    gsap.timeline({ defaults: { ease: 'power4.inOut' }, onComplete: finish })
      .to('.boot-sequence__actions, .boot-sequence__subtitle', { autoAlpha: 0, y: -12, duration: 0.24 })
      .to('.boot-sequence__orbit', { scale: 1.7, rotation: 54, autoAlpha: 0.18, duration: 0.72 }, '<')
      .to('.boot-sequence__word', { letterSpacing: '0.36em', filter: 'blur(7px)', autoAlpha: 0, duration: 0.58 }, '<+0.08')
      .to('.boot-sequence__door--left', { xPercent: -102, duration: 0.82 }, '-=0.06')
      .to('.boot-sequence__door--right', { xPercent: 102, duration: 0.82 }, '<')
      .to(root.current, { autoAlpha: 0, duration: 0.18 }, '-=0.12')
  })

  if (!visible) return null

  const letters = 'LARKHESIA'.split('')

  return (
    <div ref={root} className="boot-sequence" role="dialog" aria-modal="true" aria-label="进入 LARKHESIA">
      <div className="boot-sequence__door boot-sequence__door--left" />
      <div className="boot-sequence__door boot-sequence__door--right" />
      <div className="boot-sequence__stars" aria-hidden="true" />
      <div className="boot-sequence__core">
        <div className="boot-sequence__orbit" aria-hidden="true">
          <span /><span /><span />
        </div>
        <div className="boot-sequence__sigil" aria-hidden="true">
          <img src="/brand/znz-cosmic-mark.svg" alt="" />
        </div>
        <h1 className="boot-sequence__word" aria-label="LARKHESIA">
          {letters.map((letter, index) => <span key={`${letter}-${index}`}>{letter}</span>)}
        </h1>
        <p className="boot-sequence__subtitle">拉克希亚 · 星轨接入</p>
        <div className="boot-sequence__actions">
          <button type="button" onClick={() => enter(true)} disabled={entering} data-magnetic>
            <Volume2 size={17} aria-hidden="true" /> 有声进入
          </button>
          <button type="button" onClick={() => enter(false)} disabled={entering} data-magnetic>
            <VolumeX size={17} aria-hidden="true" /> 静音进入
          </button>
        </div>
      </div>
    </div>
  )
}
