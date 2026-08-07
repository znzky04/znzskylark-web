import { useEffect, useRef, useState } from 'react'
import { Music2, Pause, Play, SkipForward } from 'lucide-react'
import { siteConfig } from '../../content/site'

export function AudioControl() {
  const audioRef = useRef<HTMLAudioElement>(null)
  const [playing, setPlaying] = useState(false)
  const [trackIndex, setTrackIndex] = useState(0)
  const [continuePlayback, setContinuePlayback] = useState(false)
  const track = siteConfig.backgroundMusic[trackIndex]

  useEffect(() => {
    if (!continuePlayback || !audioRef.current) return
    const audio = audioRef.current
    audio.load()
    void audio.play().then(() => setPlaying(true)).catch(() => setPlaying(false)).finally(() => setContinuePlayback(false))
  }, [continuePlayback, trackIndex])

  const toggle = async () => {
    const audio = audioRef.current
    if (!audio || siteConfig.backgroundMusicPlaceholder) return

    if (audio.paused) {
      await audio.play()
      setPlaying(true)
    } else {
      audio.pause()
      setPlaying(false)
    }
  }

  const playNextTrack = () => {
    setContinuePlayback(true)
    setTrackIndex((current) => (current + 1) % siteConfig.backgroundMusic.length)
  }

  const skipTrack = () => {
    setContinuePlayback(playing)
    setTrackIndex((current) => (current + 1) % siteConfig.backgroundMusic.length)
  }

  return (
    <div className="fixed bottom-5 left-5 z-50">
      <audio ref={audioRef} src={track.src} onEnded={playNextTrack} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} />
      <div className="flex overflow-hidden rounded-full border border-[var(--line)] bg-[#071316]/74 text-sm text-[var(--ink)] shadow-[0_12px_42px_rgba(0,0,0,0.28)] backdrop-blur-xl">
        <button
          className="group inline-flex items-center gap-2 px-4 py-3 transition hover:bg-white/8"
          onClick={toggle}
          title={siteConfig.backgroundMusicPlaceholder ? '把音乐文件放到 public/audio 后启用' : `播放/暂停背景音乐：${track.label}`}
        >
          <Music2 size={16} className="text-[var(--gold)]" />
          {siteConfig.backgroundMusicPlaceholder ? '音乐占位' : playing ? <Pause size={16} /> : <Play size={16} />}
        </button>
        <button
          className="grid place-items-center border-l border-[var(--line)] px-3 transition hover:bg-white/8 disabled:cursor-not-allowed disabled:opacity-35"
          onClick={skipTrack}
          disabled={siteConfig.backgroundMusicPlaceholder || siteConfig.backgroundMusic.length < 2}
          title={`下一首：${siteConfig.backgroundMusic[(trackIndex + 1) % siteConfig.backgroundMusic.length].label}`}
          aria-label="切换下一首背景音乐"
        >
          <SkipForward size={16} />
        </button>
      </div>
    </div>
  )
}
