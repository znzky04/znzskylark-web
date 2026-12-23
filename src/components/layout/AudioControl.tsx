import { useEffect, useId, useRef, useState } from 'react'
import { Music2, Pause, Play, SkipForward, X } from 'lucide-react'
import { siteConfig } from '../../content/site'
import { useAudioRuntime } from '../audio/audioRuntime'
import '../../styles/audio-control.css'

export function AudioControl() {
  const { playing, trackIndex, track, toggle, next } = useAudioRuntime()
  const [open, setOpen] = useState(false)
  const [playbackError, setPlaybackError] = useState('')
  const rootRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const panelId = useId()
  const nextTrack = siteConfig.backgroundMusic[(trackIndex + 1) % siteConfig.backgroundMusic.length]

  const closePanel = () => {
    setOpen(false)
    triggerRef.current?.focus()
  }

  useEffect(() => {
    if (!open) return

    const handlePointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !rootRef.current?.contains(event.target)) setOpen(false)
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false)
        triggerRef.current?.focus()
      }
    }

    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  const togglePlayback = async () => {
    setPlaybackError('')
    try {
      await toggle()
    } catch {
      setPlaybackError('音乐暂时无法播放，请重试。')
    }
  }

  return (
    <div className="audio-control" ref={rootRef}>
      <button
        ref={triggerRef}
        type="button"
        className="audio-control__trigger"
        onClick={() => setOpen((current) => !current)}
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={`${open ? '收起' : '展开'}音乐播放器${playing ? '，正在播放' : ''}`}
        title={playing ? `正在播放：${track.label}` : '背景音乐'}
        data-playing={playing}
      >
        <Music2 size={18} aria-hidden="true" />
        {playing && <span className="audio-control__indicator" aria-hidden="true" />}
      </button>

      {open && (
        <section id={panelId} className="audio-control__panel" aria-label="背景音乐">
          <div className="audio-control__heading">
            <strong>背景音乐</strong>
            <button type="button" className="audio-control__close" onClick={closePanel} aria-label="收起音乐播放器">
              <X size={17} aria-hidden="true" />
            </button>
          </div>
          <p className="audio-control__track" aria-live="polite">{track.label}</p>
          <p className="audio-control__status">{playing ? '正在播放' : '已暂停'} · {trackIndex + 1} / {siteConfig.backgroundMusic.length}</p>
          <div className="audio-control__actions">
            <button
              type="button"
              className="audio-control__play"
              onClick={() => void togglePlayback()}
              disabled={siteConfig.backgroundMusicPlaceholder}
              aria-label={playing ? '暂停背景音乐' : '播放背景音乐'}
            >
              {playing ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
              <span>{playing ? '暂停' : '播放'}</span>
            </button>
            <button
              type="button"
              className="audio-control__next"
              onClick={() => { setPlaybackError(''); next() }}
              disabled={siteConfig.backgroundMusicPlaceholder || siteConfig.backgroundMusic.length < 2}
              title={`下一首：${nextTrack.label}`}
              aria-label="切换下一首背景音乐"
            >
              <SkipForward size={16} aria-hidden="true" />
              <span>下一首</span>
            </button>
          </div>
          {playbackError && <p className="audio-control__error" role="status">{playbackError}</p>}
        </section>
      )}
    </div>
  )
}
