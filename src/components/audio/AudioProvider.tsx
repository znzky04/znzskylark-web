import {
  useEffect,
  useRef,
  useState,
  type PropsWithChildren,
} from 'react'
import { siteConfig } from '../../content/site'
import { AudioRuntimeContext } from './audioRuntime'

export function AudioProvider({ children }: PropsWithChildren) {
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const graphRef = useRef<{ context: globalThis.AudioContext; analyser: AnalyserNode } | null>(null)
  const levelRef = useRef(0)
  const resumeAfterTrackChange = useRef(false)
  const [playing, setPlaying] = useState(false)
  const [trackIndex, setTrackIndex] = useState(0)
  const track = siteConfig.backgroundMusic[trackIndex]

  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = 0.34
  }, [])

  const ensureGraph = async () => {
    const audio = audioRef.current
    if (!audio) return

    if (!graphRef.current) {
      const context = new globalThis.AudioContext()
      const source = context.createMediaElementSource(audio)
      const analyser = context.createAnalyser()
      analyser.fftSize = 256
      analyser.smoothingTimeConstant = 0.82
      source.connect(analyser)
      analyser.connect(context.destination)
      graphRef.current = { context, analyser }
    }

    if (graphRef.current.context.state === 'suspended') {
      await graphRef.current.context.resume()
    }
  }

  const play = async () => {
    if (siteConfig.backgroundMusicPlaceholder || !audioRef.current) return
    await ensureGraph()
    await audioRef.current.play()
    setPlaying(true)
  }

  const pause = () => {
    audioRef.current?.pause()
    setPlaying(false)
  }

  const toggle = async () => {
    if (audioRef.current?.paused) await play()
    else pause()
  }

  const next = () => {
    resumeAfterTrackChange.current = Boolean(audioRef.current && !audioRef.current.paused)
    setTrackIndex((current) => (current + 1) % siteConfig.backgroundMusic.length)
  }

  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return

    audio.load()
    if (resumeAfterTrackChange.current) {
      void play().catch(() => setPlaying(false))
    }
    resumeAfterTrackChange.current = false
  }, [trackIndex])

  useEffect(() => {
    const frequencyData = new Uint8Array(128)
    let frame = 0

    const sample = () => {
      const analyser = graphRef.current?.analyser
      if (analyser && audioRef.current && !audioRef.current.paused) {
        analyser.getByteFrequencyData(frequencyData)
        let total = 0
        for (let index = 5; index < 54; index += 1) total += frequencyData[index] ?? 0
        const average = total / 49 / 255
        levelRef.current += (average - levelRef.current) * 0.18
      } else {
        levelRef.current *= 0.9
      }
      frame = requestAnimationFrame(sample)
    }

    frame = requestAnimationFrame(sample)
    return () => cancelAnimationFrame(frame)
  }, [])

  useEffect(() => () => {
    void graphRef.current?.context.close()
  }, [])

  return (
    <AudioRuntimeContext.Provider value={{ playing, trackIndex, track, levelRef, play, pause, toggle, next }}>
      {children}
      <audio
        ref={audioRef}
        src={track.src}
        preload="metadata"
        onEnded={next}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      />
    </AudioRuntimeContext.Provider>
  )
}
