import { Music2, Pause, Play, SkipForward } from 'lucide-react'
import { siteConfig } from '../../content/site'
import { useAudioRuntime } from '../audio/audioRuntime'

export function AudioControl() {
  const { playing, trackIndex, track, toggle, next } = useAudioRuntime()
  const nextTrack = siteConfig.backgroundMusic[(trackIndex + 1) % siteConfig.backgroundMusic.length]

  return (
    <div className="audio-control">
      <div className="audio-control__body">
        <button
          type="button"
          className="audio-control__toggle"
          onClick={() => void toggle()}
          title={siteConfig.backgroundMusicPlaceholder ? '背景音乐尚未启用' : `播放或暂停：${track.label}`}
          aria-label={playing ? '暂停背景音乐' : '播放背景音乐'}
          data-magnetic
        >
          <Music2 className="audio-control__music" size={17} aria-hidden="true" />
          {playing ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
          <span className="audio-control__track" aria-hidden="true">
            {String(trackIndex + 1).padStart(2, '0')}
          </span>
        </button>
        <button
          type="button"
          className="audio-control__next"
          onClick={next}
          disabled={siteConfig.backgroundMusicPlaceholder || siteConfig.backgroundMusic.length < 2}
          title={`下一首：${nextTrack.label}`}
          aria-label="切换下一首背景音乐"
          data-magnetic
        >
          <SkipForward size={16} aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}
