import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { Link } from 'react-router-dom'
import { ArrowDown, ArrowUpRight, Pause, Play } from 'lucide-react'
import { profile } from '../../content/profile'
import { projects } from '../../content/projects'
import '../../styles/chromatic-pulse.css'

const featured = projects.find((project) => project.id === 'comfyui-agent-studio')!
const trace = projects.find((project) => project.id === 'gametrace-ai')!
const avatar = projects.find((project) => project.id === 'avatar-motion')!
const audio = projects.find((project) => project.id === 'expert-audio')!
const jam = projects.find((project) => project.id === 'game-jam')!
const separation = projects.find((project) => project.id === 'source-separation')!
const waveHeights = [12, 20, 42, 72, 96, 70, 36, 18, 28, 58, 90, 112, 88, 52, 26, 16, 42, 82, 108, 72, 32, 18, 34, 66, 100, 84, 44, 20, 12]

function ProjectLink({ id, source }: { id?: string; source?: string }) {
  return id ? <Link className="pulse-project-link" to={'/projects/' + id}>打开工程案例 <ArrowUpRight size={22} aria-hidden="true" /></Link>
    : source ? <a className="pulse-project-link" href={source} target="_blank" rel="noreferrer">查看项目代码 <ArrowUpRight size={21} aria-hidden="true" /></a> : null
}

export function PulsePage() {
  const hero = useRef<HTMLElement>(null)
  const disc = useRef<HTMLDivElement>(null)
  const [paused, setPaused] = useState(false)
  const [reduced, setReduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [visible, setVisible] = useState(true)
  const [onScreen, setOnScreen] = useState(true)
  const moving = !paused && !reduced && visible && onScreen

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    const updatePreference = () => setReduced(preference.matches)
    const updateVisibility = () => setVisible(!document.hidden)
    preference.addEventListener('change', updatePreference)
    document.addEventListener('visibilitychange', updateVisibility)
    const observer = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting))
    if (hero.current) observer.observe(hero.current)
    return () => {
      preference.removeEventListener('change', updatePreference)
      document.removeEventListener('visibilitychange', updateVisibility)
      observer.disconnect()
    }
  }, [])

  function followPointer(event: PointerEvent<HTMLDivElement>) {
    if (!moving || event.pointerType !== 'mouse') return
    const bounds = event.currentTarget.getBoundingClientRect()
    disc.current?.style.setProperty('--pulse-tilt-x', `${((event.clientY - bounds.top) / bounds.height - 0.5) * -14}deg`)
    disc.current?.style.setProperty('--pulse-tilt-y', `${((event.clientX - bounds.left) / bounds.width - 0.5) * 14}deg`)
  }

  function resetPointer() {
    disc.current?.style.setProperty('--pulse-tilt-x', '0deg')
    disc.current?.style.setProperty('--pulse-tilt-y', '0deg')
  }

  return (
    <main className="pulse-page" data-motion={moving ? 'on' : 'off'}>
      <section className="pulse-hero" ref={hero} aria-labelledby="pulse-title">
        <div className="pulse-cover-copy">
          <h1 id="pulse-title" aria-label="Enze Zhou"><span lang="en">ENZE</span><span lang="en">ZHOU<span className="pulse-name-dot">.</span></span></h1>
          <div className="pulse-cover-identity"><strong>周恩泽</strong><span>AI 应用<br />声音与交互</span></div>
        </div>
        <div className="pulse-turntable" onPointerMove={followPointer} onPointerLeave={resetPointer} aria-hidden="true">
          <div className="pulse-turntable-plane" ref={disc}>
            <div className="pulse-disc-shadow" />
            <div className="pulse-disc">
              <div className="pulse-disc-grooves" />
              <div className="pulse-disc-slice" />
              <div className="pulse-disc-label"><span>MAKE</span><span>IT</span><span>PLAY.</span></div>
              <div className="pulse-disc-hole" />
            </div>
            <svg className="pulse-needle" viewBox="0 0 420 440"><path d="M390 36 316 36 190 204" /><circle cx="390" cy="36" r="12" /><path d="m177 205 19-22 23 20-18 22Z" /></svg>
          </div>
        </div>
        <div className="pulse-cover-bottom">
          <p>在杜克大学读 ECE 硕士。<br />把想法做成应用，让声音与角色有新的表达。</p>
          <div className="pulse-cover-actions">
            <button className="pulse-motion-control" type="button" disabled={reduced} aria-pressed={paused || reduced} onClick={() => { setPaused((current) => !current); resetPointer() }} aria-label={reduced ? 'PULSE 已根据系统偏好静态展示' : paused ? '继续 PULSE 动效' : '暂停 PULSE 动效'}>{paused || reduced ? <Play size={15} /> : <Pause size={15} />}<span>{reduced ? '静态展示' : paused ? '继续动态' : '暂停动态'}</span></button>
            <a className="pulse-open-work" href="#lab-work">进入作品 <ArrowDown size={25} aria-hidden="true" /></a>
          </div>
        </div>
      </section>

      <section className="pulse-work" id="lab-work" aria-labelledby="pulse-work-title">
        <div className="pulse-work-heading"><h2 id="pulse-work-title" lang="en">IDEAS IN<br /><em>MOTION.</em></h2><p>工程、声音、游戏。<br />六个可以展开讲的实践。</p></div>
        <article className="pulse-studio">
          <div className="pulse-studio-title"><h3>Cel<br /><span>Frame</span></h3><p>{featured.purpose}</p></div>
          <div className="pulse-flow" aria-label="ComfyUI 工作流：请求、校验、生成、记录">
            <span>请求<small>Agent / CLI / Web</small></span><i aria-hidden="true" />
            <span>校验<small>版本与参数</small></span><i aria-hidden="true" />
            <span>生成<small>ComfyUI</small></span><i aria-hidden="true" />
            <span>记录<small>结果与 manifest</small></span>
          </div>
          <div className="pulse-studio-bottom"><p>从工作流到每张试稿都能回看参数，方便比较不同画法。</p><div><strong>{featured.highlight}</strong><small>{featured.evidenceNote}</small><ProjectLink id={featured.id} /></div></div>
        </article>

        <div className="pulse-pair">
          <article className="pulse-trace">
            <div className="pulse-trace-art" aria-hidden="true"><span>TRACE</span><svg viewBox="0 0 700 160"><path d="M0 90H100L122 28 150 130 180 90H284L309 51 337 112 358 90H470L510 16 552 141 590 90H700" /><circle cx="510" cy="16" r="10" /><circle cx="552" cy="141" r="10" /></svg></div>
            <h3>{trace.title}</h3><p>{trace.summary}</p><strong className="pulse-result">{trace.highlight}</strong><small className="pulse-evidence">{'evidenceNote' in trace ? trace.evidenceNote : ''}</small>
          </article>
          <article className="pulse-avatar">
            <div className="pulse-voice-art" aria-hidden="true">{waveHeights.map((height, index) => <i key={index} style={{ height: `${height}%` }} />)}</div>
            <h3>语音驱动的<br />3D 虚拟角色</h3><p>{avatar.summary}</p><strong className="pulse-result">{avatar.highlight}</strong>
          </article>
        </div>

        <article className="pulse-audio">
          <div className="pulse-audio-type" aria-hidden="true"><span>AUDIO</span><span>AUDIO</span><span>AUDIO</span></div>
          <div className="pulse-audio-copy"><h3>{audio.title}</h3><p>{audio.summary}</p><strong className="pulse-result">{audio.highlight}</strong><a className="pulse-project-link" href="/#work/dialogue/1">阅读项目 <ArrowUpRight size={21} aria-hidden="true" /></a></div>
        </article>

        <div className="pulse-bottom-pair">
          <article className="pulse-jam">
            <div className="pulse-jam-type" aria-hidden="true"><span>GAME</span><span>ON!</span></div>
            <h3>{jam.title}</h3><p>{jam.summary}</p><strong className="pulse-result">{jam.highlight}</strong>
          </article>
          <article className="pulse-separation">
            <div className="pulse-separation-art" aria-hidden="true"><svg viewBox="0 0 600 200"><path d="M0 100C40 0 80 200 120 100S200 0 240 100S320 200 360 100S440 0 480 100S560 200 600 100" /><path d="M0 100C40 170 80 30 120 100S200 170 240 100S320 30 360 100S440 170 480 100S560 30 600 100" /></svg></div>
            <h3>{separation.title}</h3><p>{separation.summary}</p><strong className="pulse-result">{separation.highlight}</strong><small className="pulse-evidence">{'evidenceNote' in separation ? separation.evidenceNote : ''}</small><ProjectLink source={'sourceUrl' in separation ? separation.sourceUrl : undefined} /></article>
        </div>
      </section>

      <section className="pulse-about" id="lab-about" aria-labelledby="pulse-about-title">
        <h2 id="pulse-about-title">声音之外，<br /><span>继续探索。</span></h2>
        <div className="pulse-about-copy"><p>{profile.intro}</p><dl><div><dt>现在</dt><dd>{profile.school}<span>{profile.major} · {profile.graduation}</span></dd></div><div><dt>之前</dt><dd>西交利物浦大学<span>信息与计算科学 · 本科 · 2022—2026</span></dd></div><div><dt>实践</dt><dd>LLM 应用助理工程师<span>苏州百智通 · 2025.06—08<br />Dify 教育视频工作流与 MCP 工具编排</span></dd></div></dl><Link className="pulse-project-link" to="/notes">读一些记录 <ArrowUpRight size={22} /></Link></div>
      </section>
    </main>
  )
}
