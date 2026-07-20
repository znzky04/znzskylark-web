import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'

gsap.registerPlugin(useGSAP)

export function BootSequence() {
  const root = useRef<HTMLDivElement | null>(null)
  const [visible, setVisible] = useState(true)

  useEffect(() => {
    if (!visible) return
    const previousOverflow = document.body.style.overflow
    window.scrollTo(0, 0)
    document.body.style.overflow = 'hidden'

    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [visible])

  useGSAP(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setVisible(false)
      return
    }

    const timeline = gsap.timeline({ defaults: { ease: 'power3.out' } })
    timeline
      .fromTo('.boot-sequence__mark', { autoAlpha: 0, scale: 0.68, rotation: -14 }, { autoAlpha: 1, scale: 1, rotation: 0, duration: 0.62 })
      .fromTo('.boot-sequence__word', { autoAlpha: 0, y: 36, letterSpacing: '0.48em' }, { autoAlpha: 1, y: 0, letterSpacing: '0.16em', duration: 0.78 }, '-=0.2')
      .fromTo('.boot-sequence__meta', { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 0.48 }, '-=0.42')
      .to('.boot-sequence__progress span', { scaleX: 1, duration: 0.82, ease: 'power2.inOut' }, '-=0.2')
      .to('.boot-sequence__core', { autoAlpha: 0, scale: 1.08, duration: 0.34 }, '+=0.08')
      .to('.boot-sequence__door--left', { xPercent: -104, duration: 0.78, ease: 'power4.inOut' }, '<')
      .to('.boot-sequence__door--right', { xPercent: 104, duration: 0.78, ease: 'power4.inOut' }, '<')
      .to(root.current, {
        autoAlpha: 0,
        duration: 0.2,
        onComplete: () => {
          window.scrollTo(0, 0)
          setVisible(false)
        },
      }, '-=0.08')
  }, { scope: root })

  if (!visible) return null

  return (
    <div ref={root} className="boot-sequence" role="status" aria-label="正在打开 ZNZSKYLARK">
      <div className="boot-sequence__door boot-sequence__door--left" />
      <div className="boot-sequence__door boot-sequence__door--right" />
      <div className="boot-sequence__core">
        <div className="boot-sequence__mark">星</div>
        <p className="boot-sequence__word">ZNZSKYLARK</p>
        <p className="boot-sequence__meta">PERSONAL SIGNAL / INITIALIZING</p>
        <div className="boot-sequence__progress" aria-hidden="true"><span /></div>
      </div>
    </div>
  )
}
