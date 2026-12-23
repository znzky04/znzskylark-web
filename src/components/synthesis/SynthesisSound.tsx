import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Pause, Play, SkipForward } from 'lucide-react'
import { siteConfig } from '../../content/site'
import { SoundPrint } from '../audio/SoundPrint'
import { useAudioRuntime } from '../audio/audioRuntime'
import { RadioBookmark } from './RadioBookmark'
import { RadioDoor } from './RadioDoor'
import '../../styles/synthesis-sound.css'

const reducedMotionQuery = '(prefers-reduced-motion: reduce)'

function subscribeMotionPreference(update: () => void) {
  const preference = window.matchMedia(reducedMotionQuery)
  preference.addEventListener('change', update)
  return () => preference.removeEventListener('change', update)
}

function RoomListening() {
  const { setDoorOpenness, bandsAvailable } = useAudioRuntime()
  const panel = useRef<HTMLDivElement>(null)
  const [openness, setOpenness] = useState(1)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const section = panel.current?.closest('section')
    if (!section) return
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting))
    observer.observe(section)
    return () => { observer.disconnect(); setDoorOpenness(1) }
  }, [setDoorOpenness])

  useEffect(() => {
    setDoorOpenness(visible && bandsAvailable ? openness : 1)
  }, [openness, visible, bandsAvailable, setDoorOpenness])

  return <div className="ss-room-desk" ref={panel}>
    <RadioDoor openness={openness} onChange={setOpenness} disabled={!bandsAvailable} />
    {!bandsAvailable && <p role="status" className="ss-error">当前浏览器可播放原声，暂不支持隔门音效。</p>}
  </div>
}

export function SynthesisSound() {
  const audio = useAudioRuntime()
  const { track } = audio
  const reduced = useSyncExternalStore(subscribeMotionPreference, () => window.matchMedia(reducedMotionQuery).matches, () => true)
  const [motionPaused, setMotionPaused] = useState(false)
  const [musicError, setMusicError] = useState('')

  async function playMusic(startAt?: number) {
    setMusicError('')
    try {
      if (startAt !== undefined) await audio.play(startAt)
      else await audio.toggle()
    }
    catch { setMusicError('音乐暂时无法播放，请重试。') }
  }

  return (
    <section className="synthesis-sound" id="synthesis-sound" aria-labelledby="ss-heading">
      <div className="ss-layout">
        <div className="ss-station">
          <h2 id="ss-heading">私人<span>电台</span></h2>
          <div className="ss-music">
            <p className="ss-station-status"><i data-on={audio.playing} />{audio.playing ? '正在播放' : '待播曲目'}</p>
            <p className="ss-track">{audio.track.label}</p>
            <div className="ss-transport">
              <button type="button" className="ss-music-play" onClick={() => void playMusic()}>
                {audio.playing ? <Pause size={16} /> : <Play size={16} />} {audio.playing ? '暂停音乐' : '播放音乐'}
              </button>
              {siteConfig.backgroundMusic.length > 1 && <button type="button" onClick={() => { setMusicError(''); audio.next() }}>
                <SkipForward size={15} /> 切换曲目
              </button>}
            </div>
            {musicError && <p role="status" className="ss-error">{musicError}</p>}
          </div>
        </div>
        <div className="ss-visual">
          <div className="ss-plot">
            <SoundPrint className="ss-print" levelRef={audio.levelRef} playing={audio.playing && audio.bandsAvailable}
              channel={audio.trackIndex} paused={motionPaused} reduced={reduced} />
          </div>
          <div className="ss-caption">
            <span>{audio.bandsAvailable ? '随音乐能量变化的声纹' : '静态声纹'}</span>
            {audio.bandsAvailable && <button type="button" disabled={reduced} onClick={() => setMotionPaused(value => !value)}>
              {motionPaused || reduced ? <Play size={12} /> : <Pause size={12} />}{reduced ? '静态声纹' : motionPaused ? '继续声纹动效' : '暂停声纹动效'}
            </button>}
          </div>
        </div>
        <div className="ss-intro">
          <h3 id="ss-cue-title">借你一只耳机<span>。</span></h3>
        </div>
        <div className="ss-listening" role="group" aria-labelledby="ss-cue-title">
          <div className="ss-bookmark-desk">
            <RadioBookmark key={track.src} onPlay={at => void playMusic(at)} />
          </div>
          <RoomListening />
        </div>
      </div>
    </section>
  )
}
