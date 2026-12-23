import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowDown, ArrowUpRight, Pause, Play, RotateCcw, Square, Volume2 } from 'lucide-react'
import { SoundPrint } from '../audio/SoundPrint'
import { instruments, useRhythmWeaver } from '../audio/useRhythmWeaver'
import { useAudioRuntime } from '../audio/audioRuntime'
import { profile } from '../../content/profile'
import { projects } from '../../content/projects'
import { siteConfig } from '../../content/site'
import '../../styles/world-radio.css'

const separation = projects.find((project) => project.id === 'source-separation')!
const conversation = projects.find((project) => project.id === 'expert-audio')!
const avatar = projects.find((project) => project.id === 'avatar-motion')!
const studio = projects.find((project) => project.id === 'comfyui-agent-studio')!
const trace = projects.find((project) => project.id === 'gametrace-ai')!
const jam = projects.find((project) => project.id === 'game-jam')!

function RhythmWeaver({ beforePlay, musicPlaying }: { beforePlay: () => void; musicPlaying: boolean }) {
  const { rootRef, pattern, bpm, setBpm, running, starting, activeStep, error, start, stop, toggleStep, resetPattern, syncopate } = useRhythmWeaver(beforePlay, musicPlaying)

  return (
    <section className="radio-weaver" id="radio-playground" ref={rootRef} aria-labelledby="radio-weaver-title">
      <div className="radio-weaver-intro">
        <h2 id="radio-weaver-title">现在，<br />轮到你了。</h2>
        <p>点亮几格，编一段属于此刻的节奏。<br />没有乐理要求，也没有正确答案。</p>
        <span className="radio-experiment-note">站内小实验 · 八步节奏织机</span>
        <div className="radio-tempo">
          <label htmlFor="radio-tempo">速度 <strong>{bpm} <span>BPM</span></strong></label>
          <input id="radio-tempo" type="range" min="60" max="140" step="4" value={bpm} onChange={(event) => setBpm(Number(event.target.value))} />
        </div>
      </div>
      <div className="radio-weaver-instrument">
        <div className="radio-beats" role="group" aria-label="八步节奏编排">
          {pattern.map((row, instrument) => (
            <div className="radio-instrument-row" key={instruments[instrument]}>
              <span className="radio-instrument-name">{instruments[instrument]}<small>{['LOW', 'WOOD', 'BELL'][instrument]}</small></span>
              <div className="radio-beat-row">
                {row.map((active, step) => <button className="radio-beat" type="button" key={step} data-active={active} data-current={activeStep === step} aria-pressed={active} aria-label={`${instruments[instrument]}，第 ${step + 1} 步`} onClick={() => toggleStep(instrument, step)}><span>{step + 1}</span><i aria-hidden="true" /></button>)}
              </div>
            </div>
          ))}
        </div>
        <div className="radio-weaver-toolbar">
          <button className="radio-button radio-button-lime" type="button" onClick={() => running || starting ? stop() : void start()} aria-label={running || starting ? '停止节奏' : '播放节奏'}>{running || starting ? <Square size={15} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}<span>{starting ? '取消启动' : running ? '停止节奏' : '播放节奏'}</span></button>
          <div className="radio-pattern-actions"><button type="button" onClick={syncopate}>试试切分</button><button type="button" onClick={resetPattern} aria-label="重置节奏"><RotateCcw size={14} aria-hidden="true" />重置</button></div>
        </div>
        <div className="radio-weaver-status" role="status">{error || (running ? `正在播放 · ${bpm} BPM · 滚动离开即停止` : '默认静音。播放实验时，背景音乐会暂停。')}</div>
      </div>
    </section>
  )
}

function WaveDiagram() {
  return <svg className="radio-wave-diagram" viewBox="0 0 680 260" aria-hidden="true">
    {[0, 1, 2].map((line) => <path key={line} d={Array.from({ length: 181 }, (_, point) => {
      const x = 28 + point * 3.47
      const envelope = Math.sin(point / 180 * Math.PI) ** 1.5
      const wave = Math.sin(point * (0.18 + line * 0.055) + line) * (line === 0 ? 53 : 28) + (line === 0 ? Math.sin(point * 0.5) * 15 : 0)
      return `${point === 0 ? 'M' : 'L'}${x.toFixed(1)},${(64 + line * 73 + wave * envelope).toFixed(1)}`
    }).join(' ')} fill="none" stroke={line === 0 ? '#f2dfcd' : line === 1 ? '#d9e68a' : '#c993a1'} strokeWidth={line === 0 ? 1 : 1.6} />)}
  </svg>
}

function SourceLink({ href }: { href: string }) {
  return <a className="radio-text-link" href={href} target="_blank" rel="noreferrer">阅读项目代码 <ArrowUpRight size={17} aria-hidden="true" /></a>
}

export function RadioPage() {
  const audio = useAudioRuntime()
  const [paused, setPaused] = useState(false)
  const [error, setError] = useState('')
  const [reduced, setReduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setReduced(preference.matches)
    preference.addEventListener('change', update)
    return () => preference.removeEventListener('change', update)
  }, [])

  async function toggleMusic() {
    setError('')
    try { await audio.toggle() } catch { setError('音乐暂时无法播放，请再试一次。') }
  }

  return (
    <main className="radio-page" data-channel={audio.trackIndex} data-motion={paused || reduced ? 'off' : 'on'}>
      <section className="radio-opening" aria-labelledby="radio-title">
        <div className="radio-opening-top"><span>周恩泽的私人电台</span><span>AI · SOUND · INTERACTION</span></div>
        <div className="radio-opening-body">
          <div className="radio-opening-copy">
            <h1 id="radio-title"><span>STAY</span><span>A LITTLE.</span></h1>
            <p>找一个频道，把声音打开。<br />这里有作品，也有可以随手玩的小实验。</p>
            <a className="radio-down-link" href="#radio-playground">给自己编一段节奏 <ArrowDown size={17} aria-hidden="true" /></a>
          </div>
          <div className="radio-soundprint-wrap">
            <SoundPrint className="radio-soundprint" levelRef={audio.levelRef} playing={audio.playing} channel={audio.trackIndex} paused={paused} reduced={reduced} />
            <div className="radio-soundprint-caption"><span>{audio.playing ? '声纹随音量起伏' : '声音尚未打开'}</span><button type="button" aria-label={reduced ? '声纹已按系统偏好静止' : paused ? '继续声纹动效' : '暂停声纹动效'} disabled={reduced} onClick={() => setPaused((value) => !value)}>{paused || reduced ? <Play size={12} aria-hidden="true" /> : <Pause size={12} aria-hidden="true" />}{reduced ? '静态声纹' : paused ? '继续动效' : '暂停动效'}</button></div>
          </div>
        </div>
        <div className="radio-channels" aria-label="选择音乐频道">
          <div className="radio-channel-label"><Volume2 size={18} aria-hidden="true" /><span>选一个<br />播放频道</span></div>
          <div className="radio-channel-list">
            {siteConfig.backgroundMusic.map((track, index) => <button className="radio-channel" type="button" key={track.src} aria-pressed={audio.trackIndex === index} onClick={() => { setError(''); audio.selectTrack(index) }}><span className="radio-channel-number">{String(index + 1).padStart(2, '0')}</span><span className="radio-channel-title">{track.label}<small>{audio.trackIndex === index ? audio.playing ? '正在播放' : '已选择 · 点击右侧播放' : '切换到这个频道'}</small></span><span className="radio-channel-dot" aria-hidden="true" /></button>)}
          </div>
          <button className="radio-channel-play" type="button" onClick={() => void toggleMusic()} aria-label={audio.playing ? '暂停电台音乐' : '播放电台音乐'}>{audio.playing ? <Pause size={24} aria-hidden="true" /> : <Play size={24} aria-hidden="true" />}</button>
        </div>
        {error && <p className="radio-playback-error" role="status">{error}</p>}
        <div className="radio-opening-bottom"><span>听音乐，或者顺着节目单往下走。</span><a href="#world-work">浏览作品 <ArrowDown size={14} aria-hidden="true" /></a></div>
      </section>

      <RhythmWeaver beforePlay={audio.pause} musicPlaying={audio.playing} />

      <section className="radio-programme" id="world-work" aria-labelledby="radio-programme-title">
        <header className="radio-programme-heading"><h2 id="radio-programme-title">节目单</h2><p>六个项目。<br />从声音出发，走向可以使用的系统。</p><span lang="en">THE<br />PROGRAMME</span></header>

        <article className="radio-separation" aria-labelledby="radio-separation-title">
          <div className="radio-separation-copy"><h3 id="radio-separation-title">深度学习<br />音频源分离</h3><p>{separation.summary}</p><strong className="radio-result">{separation.highlight}</strong><p className="radio-evidence">{separation.evidenceNote}</p><SourceLink href={separation.sourceUrl} /></div>
          <div className="radio-separation-art"><div className="radio-sound-statement" aria-hidden="true">听见混合。<br /><span>也听见分别。</span></div><WaveDiagram /><p>混合与分离的概念示意 · 非实验波形</p></div>
        </article>

        <div className="radio-voices">
          <article className="radio-conversation" aria-labelledby="radio-conversation-title"><div className="radio-dialogue-flow" aria-hidden="true"><span>文章</span><span>对话</span><span>声音</span></div><h3 id="radio-conversation-title">{conversation.title}</h3><p>{conversation.summary}</p><strong className="radio-result">{conversation.highlight}</strong><a className="radio-text-link" href="/#work/dialogue/1">阅读项目</a><span className="radio-project-tools">Python / LLM / TTS</span></article>
          <article className="radio-avatar" aria-labelledby="radio-avatar-title"><span className="radio-avatar-type" aria-hidden="true">声<span>形</span></span><h3 id="radio-avatar-title">语音驱动的 3D<br />虚拟角色面部动画</h3><p>{avatar.summary}</p><strong className="radio-result">{avatar.highlight}</strong><span className="radio-project-tools">Unity / Blender / C# / TTS</span></article>
        </div>

        <article className="radio-studio" aria-labelledby="radio-studio-title">
          <div className="radio-studio-intro"><h3 id="radio-studio-title">Cel<br />Frame</h3><p>{studio.purpose}</p><Link className="radio-text-link" to={studio.detailPath}>进入完整工程案例 <ArrowUpRight size={18} aria-hidden="true" /></Link><span className="radio-evidence">从工作流到每张试稿都能回看参数，方便比较不同画法。</span></div>
          <div className="radio-studio-detail"><p className="radio-studio-statement">让生成，<br />留下可追溯的轨迹。</p><p>{studio.summary}</p><ol className="radio-studio-flow"><li>任务提交</li><li>参数校验</li><li>工作流运行</li><li>结果留档</li></ol><strong className="radio-result">{studio.highlight}</strong><p className="radio-evidence">{studio.evidenceNote}</p></div>
        </article>

        <div className="radio-systems">
          <article className="radio-trace" aria-labelledby="radio-trace-title"><div className="radio-trace-line" aria-hidden="true"><span>重发</span><i /><span>流水</span><i /><span>余额</span></div><h3 id="radio-trace-title">{trace.title}</h3><p>{trace.summary}</p><strong className="radio-result">{trace.highlight}</strong><p className="radio-evidence">{trace.evidenceNote}</p><span className="radio-project-tools">{trace.keywords.join(' / ')}</span></article>
          <article className="radio-jam" aria-labelledby="radio-jam-title"><span className="radio-play-type" aria-hidden="true">PLAY<br />IT OUT.</span><h3 id="radio-jam-title">Persona Storm<br /><span>Game Jam</span></h3><p>{jam.summary}</p><strong className="radio-result">{jam.highlight}</strong><span className="radio-project-tools">Unity / UI / 音效 / 游戏逻辑</span></article>
        </div>
      </section>

      <section className="radio-about" id="world-about" aria-labelledby="radio-about-title"><div><h2 id="radio-about-title">这里是周恩泽。<br />欢迎来坐一会儿。</h2><div className="radio-about-links"><Link to="/notes">翻一翻我的记录 <ArrowUpRight size={17} aria-hidden="true" /></Link><a href={siteConfig.links.email}>给我写信 <ArrowUpRight size={17} aria-hidden="true" /></a><Link to="/notes/new?category=messages">公开留言 <ArrowUpRight size={17} aria-hidden="true" /></Link></div></div><div className="radio-about-copy"><p>{profile.intro}</p><span>{profile.school} · {profile.major}<br />{profile.graduation}</span><span>2022–2026 · 西交利物浦大学<br />信息与计算科学</span><span>2025.06–08 · 苏州百智通<br />LLM 应用助理工程师，参与 Dify 教育视频工作流与 MCP 工具编排。</span><a className="radio-text-link" href={siteConfig.links.github} target="_blank" rel="noreferrer">GitHub <ArrowUpRight size={16} aria-hidden="true" /></a></div></section>
    </main>
  )
}
