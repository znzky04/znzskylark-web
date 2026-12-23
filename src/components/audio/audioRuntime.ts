import { createContext, useContext, type MutableRefObject } from 'react'
import { siteConfig } from '../../content/site'

export type ListeningMode = 'full' | 'low' | 'high'
export const listeningCutoffs = { low: 250, high: 2400 } as const

export type AudioRuntime = {
  mediaRef: MutableRefObject<HTMLAudioElement | null>
  playing: boolean
  trackIndex: number
  track: (typeof siteConfig.backgroundMusic)[number]
  levelRef: MutableRefObject<number>
  listeningMode: ListeningMode
  bandsAvailable: boolean
  setListeningMode: (mode: ListeningMode) => void
  setDoorOpenness: (openness: number) => void
  rewindFiveSeconds: () => void
  play: (startAt?: number) => Promise<void>
  pause: () => void
  toggle: () => Promise<void>
  next: () => void
  selectTrack: (index: number) => void
}

export const AudioRuntimeContext = createContext<AudioRuntime | null>(null)

export function useAudioRuntime() {
  const runtime = useContext(AudioRuntimeContext)
  if (!runtime) throw new Error('useAudioRuntime must be used inside AudioProvider')
  return runtime
}
