import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PropsWithChildren,
} from 'react'
import { siteConfig } from '../../content/site'
import { AudioRuntimeContext, listeningCutoffs, type ListeningMode } from './audioRuntime'
import { radioBookmarkJump } from './radioBookmarks'

type AudioGraph = {
  context: AudioContext
  analyser: AnalyserNode
  gains: Record<ListeningMode, GainNode>
  doorFilter: BiquadFilterNode
  doorGain: GainNode
}

function applyDoorOpenness(graph: AudioGraph, openness: number, smooth: boolean) {
  const nyquist = graph.context.sampleRate / 2
  const cutoff = 440 * (nyquist / 440) ** openness
  const update = (param: AudioParam, target: number) => {
    if (smooth) param.setTargetAtTime(target, graph.context.currentTime, 0.025)
    else param.value = target
  }
  update(graph.doorFilter.frequency, cutoff)
  update(graph.doorGain.gain, 0.38 + 0.62 * openness)
}

function connectGraph(audio: HTMLAudioElement, context: AudioContext, mode: ListeningMode, openness: number): AudioGraph {
  const analyser = context.createAnalyser()
  analyser.fftSize = 256
  analyser.smoothingTimeConstant = 0.82
  analyser.connect(context.destination)
  const doorFilter = context.createBiquadFilter()
  doorFilter.type = 'lowpass'
  doorFilter.Q.value = 0
  const doorGain = context.createGain()
  doorFilter.connect(doorGain).connect(analyser)

  const input = context.createGain()
  const gains = { full: context.createGain(), low: context.createGain(), high: context.createGain() }
  input.connect(gains.full)
  for (const band of ['low', 'high'] as const) {
    const filter = context.createBiquadFilter()
    filter.type = band === 'low' ? 'lowpass' : 'highpass'
    filter.frequency.value = listeningCutoffs[band]
    filter.Q.value = 0
    input.connect(filter).connect(gains[band])
  }
  for (const path of ['full', 'low', 'high'] as const) {
    gains[path].gain.value = path === mode ? 1 : 0
    gains[path].connect(doorFilter)
  }
  const graph = { context, analyser, gains, doorFilter, doorGain }
  applyDoorOpenness(graph, openness, false)
  // Bind the media element last so failed initialization can use native playback.
  context.createMediaElementSource(audio).connect(input)
  return graph
}

export function AudioProvider({ children }: PropsWithChildren) {
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const graphRef = useRef<AudioGraph | null>(null)
  const preparingGraph = useRef(false)
  const modeRef = useRef<ListeningMode>('full')
  const doorOpennessRef = useRef(1)
  const [listeningMode, setMode] = useState<ListeningMode>('full')
  const [bandsAvailable, setBandsAvailable] = useState(() => typeof globalThis.AudioContext === 'function')
  const levelRef = useRef(0)
  const resumeAfterTrackChange = useRef(false)
  const [playing, setPlaying] = useState(false)
  const [trackIndex, setTrackIndex] = useState(0)
  const track = siteConfig.backgroundMusic[trackIndex]

  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = 0.34
  }, [])

  const setListeningMode = useCallback((mode: ListeningMode) => {
    if (modeRef.current === mode) return
    modeRef.current = mode
    setMode(mode)
    const graph = graphRef.current
    if (!graph) return
    // Briefly crossfade signal paths so an instantaneous filter change does not click.
    for (const path of ['full', 'low', 'high'] as const) {
      graph.gains[path].gain.setTargetAtTime(path === mode ? 1 : 0, graph.context.currentTime, 0.012)
    }
  }, [])

  const setDoorOpenness = useCallback((value: number) => {
    if (!Number.isFinite(value)) return
    const openness = Math.max(0, Math.min(1, value))
    if (doorOpennessRef.current === openness) return
    doorOpennessRef.current = openness
    if (graphRef.current) applyDoorOpenness(graphRef.current, openness, true)
  }, [])

  const prepareGraph = useCallback(async (audio: HTMLAudioElement) => {
    if (preparingGraph.current || !bandsAvailable) return
    preparingGraph.current = true
    let context: AudioContext | undefined
    try {
      context = new globalThis.AudioContext()
      if (context.state === 'suspended') await context.resume()
      if (audioRef.current === audio) graphRef.current = connectGraph(audio, context, modeRef.current, doorOpennessRef.current)
      else await context.close()
    } catch {
      if (context && context.state !== 'closed') void context.close().catch(() => {})
      setBandsAvailable(false)
      setListeningMode('full')
    } finally {
      preparingGraph.current = false
    }
  }, [bandsAvailable, setListeningMode])

  const play = useCallback(async (startAt?: number) => {
    if (siteConfig.backgroundMusicPlaceholder || !audioRef.current) return
    const audio = audioRef.current
    if (startAt !== undefined) {
      // An explicit jump to 0 before metadata loads can produce no native seek event.
      audio.dispatchEvent(new Event(radioBookmarkJump))
      audio.currentTime = startAt
    }
    const context = graphRef.current?.context
    if (!context) void prepareGraph(audio)
    try {
      await Promise.all([audio.play(), context?.state === 'suspended' && context.resume()])
    } catch (error) {
      audio.pause()
      throw error
    }
  }, [prepareGraph])

  const pause = () => {
    audioRef.current?.pause()
    setPlaying(false)
  }

  const toggle = async () => {
    if (audioRef.current?.paused) await play()
    else pause()
  }

  const selectTrack = (index: number) => {
    if (index === trackIndex || !siteConfig.backgroundMusic[index]) return
    resumeAfterTrackChange.current = Boolean(audioRef.current && (!audioRef.current.paused || audioRef.current.ended))
    setTrackIndex(index)
  }
  const next = () => selectTrack((trackIndex + 1) % siteConfig.backgroundMusic.length)

  const rewindFiveSeconds = () => {
    const audio = audioRef.current
    if (audio && audio.readyState >= 1) audio.currentTime = Math.max(0, audio.currentTime - 5)
  }

  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return

    if (resumeAfterTrackChange.current) {
      void play().catch(() => setPlaying(false))
    }
    resumeAfterTrackChange.current = false
  }, [trackIndex, play])

  useEffect(() => {
    if (!playing || !bandsAvailable) {
      levelRef.current = 0
      return
    }
    const frequencyData = new Uint8Array(128)
    let frame = 0

    const sample = () => {
      const analyser = graphRef.current?.analyser
      if (audioRef.current?.paused) return
      if (analyser) {
        analyser.getByteFrequencyData(frequencyData)
        const from = modeRef.current === 'low' ? 0 : 5
        const to = modeRef.current === 'low' ? 4 : 54
        let total = 0
        for (let index = from; index < to; index += 1) total += frequencyData[index] ?? 0
        const average = total / (to - from) / 255
        levelRef.current += (average - levelRef.current) * 0.18
      }
      frame = requestAnimationFrame(sample)
    }

    frame = requestAnimationFrame(sample)
    return () => {
      cancelAnimationFrame(frame)
      levelRef.current = 0
    }
  }, [playing, bandsAvailable])

  useEffect(() => () => {
    void graphRef.current?.context.close()
  }, [])

  return (
    <AudioRuntimeContext.Provider value={{
      mediaRef: audioRef, playing, trackIndex, track, levelRef, play, pause, toggle, next, selectTrack,
      listeningMode, bandsAvailable, setListeningMode, setDoorOpenness, rewindFiveSeconds,
    }}>
      {children}
      <audio
        ref={audioRef}
        src={track.src}
        preload="none"
        onEnded={next}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      />
    </AudioRuntimeContext.Provider>
  )
}
