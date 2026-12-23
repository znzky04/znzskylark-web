import { useCallback, useEffect, useRef, useState } from 'react'

export const instruments = ['低鼓', '木击', '铃音']
const initialPattern = [
  [true, false, false, false, true, false, false, false],
  [false, false, true, false, false, false, true, false],
  [true, false, false, true, false, true, false, false],
]
const alternatePattern = [
  [true, false, false, true, false, false, true, false],
  [false, true, false, false, true, false, false, true],
  [true, false, true, false, false, true, false, true],
]

type WeaveSession = {
  context: AudioContext
  master: GainNode
  interval: ReturnType<typeof setInterval> | null
  timers: Set<ReturnType<typeof setTimeout>>
  voices: Set<OscillatorNode>
}

function playTone(session: WeaveSession, instrument: number, step: number, time: number) {
  const oscillator = session.context.createOscillator()
  const envelope = session.context.createGain()
  const duration = instrument === 0 ? 0.19 : instrument === 1 ? 0.065 : 0.31
  oscillator.type = instrument === 1 ? 'triangle' : 'sine'
  if (instrument === 0) {
    oscillator.frequency.setValueAtTime(124, time)
    oscillator.frequency.exponentialRampToValueAtTime(46, time + duration)
  } else if (instrument === 1) {
    oscillator.frequency.setValueAtTime(370, time)
    oscillator.frequency.exponentialRampToValueAtTime(190, time + duration)
  } else {
    oscillator.frequency.setValueAtTime([440, 554.37, 659.25, 880, 659.25, 554.37, 440, 830.61][step], time)
  }
  envelope.gain.setValueAtTime(0.0001, time)
  envelope.gain.exponentialRampToValueAtTime(instrument === 0 ? 0.62 : 0.19, time + 0.008)
  envelope.gain.exponentialRampToValueAtTime(0.0001, time + duration)
  oscillator.connect(envelope)
  envelope.connect(session.master)
  session.voices.add(oscillator)
  oscillator.onended = () => {
    session.voices.delete(oscillator)
    oscillator.disconnect()
    envelope.disconnect()
  }
  oscillator.start(time)
  oscillator.stop(time + duration + 0.01)
}

export function useRhythmWeaver(beforePlay: () => void, musicPlaying: boolean) {
  const rootRef = useRef<HTMLElement>(null)
  const sessionRef = useRef<WeaveSession | null>(null)
  const generation = useRef(0)
  const [pattern, setPattern] = useState(initialPattern)
  const [bpm, setBpm] = useState(92)
  const [running, setRunning] = useState(false)
  const [starting, setStarting] = useState(false)
  const [activeStep, setActiveStep] = useState(-1)
  const [error, setError] = useState('')
  const patternRef = useRef(pattern)
  const bpmRef = useRef(bpm)

  useEffect(() => { patternRef.current = pattern }, [pattern])
  useEffect(() => { bpmRef.current = bpm }, [bpm])

  const stop = useCallback(() => {
    generation.current += 1
    const session = sessionRef.current
    sessionRef.current = null
    if (session) {
      if (session.interval) clearInterval(session.interval)
      session.timers.forEach(clearTimeout)
      session.voices.forEach((voice) => { try { voice.stop() } catch { /* A scheduled voice may already have ended. */ } })
      session.master.disconnect()
      void session.context.close().catch(() => undefined)
    }
    setRunning(false)
    setStarting(false)
    setActiveStep(-1)
  }, [])

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => { if (!entry.isIntersecting) stop() }, { threshold: 0.05 })
    if (rootRef.current) observer.observe(rootRef.current)
    const onVisibilityChange = () => { if (document.hidden) stop() }
    document.addEventListener('visibilitychange', onVisibilityChange)
    return () => {
      observer.disconnect()
      document.removeEventListener('visibilitychange', onVisibilityChange)
      stop()
    }
  }, [stop])

  useEffect(() => { if (musicPlaying) stop() }, [musicPlaying, stop])

  async function start() {
    if (sessionRef.current || starting) return
    const version = ++generation.current
    setError('')
    setStarting(true)
    beforePlay()
    let context: AudioContext | undefined
    try {
      context = new AudioContext()
      await context.resume()
      if (version !== generation.current || document.hidden) { await context.close(); return }
      const master = context.createGain()
      master.gain.value = 0.12
      master.connect(context.destination)
      const session: WeaveSession = { context, master, interval: null, timers: new Set(), voices: new Set() }
      sessionRef.current = session
      let nextTime = context.currentTime + 0.04
      let nextStep = 0
      const schedule = () => {
        if (sessionRef.current !== session) return
        while (nextTime < session.context.currentTime + 0.1) {
          const step = nextStep
          patternRef.current.forEach((row, instrument) => { if (row[step]) playTone(session, instrument, step, nextTime) })
          const timeout = setTimeout(() => {
            session.timers.delete(timeout)
            if (sessionRef.current === session) setActiveStep(step)
          }, Math.max(0, (nextTime - session.context.currentTime) * 1000))
          session.timers.add(timeout)
          nextTime += 60 / bpmRef.current / 2
          nextStep = (nextStep + 1) % 8
        }
      }
      schedule()
      session.interval = setInterval(schedule, 25)
      setStarting(false)
      setRunning(true)
    } catch {
      if (context && context.state !== 'closed') void context.close().catch(() => undefined)
      stop()
      setError('声音实验暂时无法启动，请检查浏览器声音权限后重试。')
    }
  }

  function toggleStep(instrument: number, step: number) {
    setPattern((current) => current.map((row, rowIndex) => rowIndex === instrument ? row.map((active, column) => column === step ? !active : active) : row))
  }

  return {
    rootRef, pattern, bpm, setBpm, running, starting, activeStep, error, start, stop, toggleStep,
    resetPattern: () => setPattern(initialPattern), syncopate: () => setPattern(alternatePattern),
  }
}
