import { createContext, useContext, type MutableRefObject } from 'react'
import { siteConfig } from '../../content/site'

export type AudioRuntime = {
  playing: boolean
  trackIndex: number
  track: (typeof siteConfig.backgroundMusic)[number]
  levelRef: MutableRefObject<number>
  play: () => Promise<void>
  pause: () => void
  toggle: () => Promise<void>
  next: () => void
}

export const AudioRuntimeContext = createContext<AudioRuntime | null>(null)

export function useAudioRuntime() {
  const runtime = useContext(AudioRuntimeContext)
  if (!runtime) throw new Error('useAudioRuntime must be used inside AudioProvider')
  return runtime
}
