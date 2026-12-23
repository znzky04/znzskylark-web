import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowDown, ArrowRight, ArrowUpRight, AudioLines, BookOpen, BrainCircuit, Gamepad2, Pause, Play, RefreshCw, Route, Shuffle } from 'lucide-react'
import { projects } from '../../content/projects'
import { profile } from '../../content/profile'
import '../../styles/world-atlas.css'

const interests = [
  { id: 'ai', name: 'AI', line: '把想法做成工具', icon: BrainCircuit, projects: ['comfyui-agent-studio', 'gametrace-ai', 'avatar-motion', 'expert-audio', 'source-separation'] },
  { id: 'sound', name: '声音', line: '从听见到表达', icon: AudioLines, projects: ['source-separation', 'avatar-motion', 'expert-audio', 'game-jam'] },
  { id: 'game', name: '游戏', line: '让规则变成体验', icon: Gamepad2, projects: ['game-jam', 'gametrace-ai'] },
  { id: 'words', name: '文字', line: '留下一种理解', icon: BookOpen, projects: ['expert-audio'] },
] as const
type InterestId = (typeof interests)[number]['id']
type Project = (typeof projects)[number]

const proposals = [
  { pair: ['ai', 'sound'], title: '一份会解释的声音档案', idea: '试想：录下一分钟环境声，让工具把“听见了什么”和“为什么这样判断”一起留下。', experiment: '先挑三段短音频，手写声音标签，再比较模型的描述与自己的听感。', question: '它能分清实际听见的声音和根据场景作出的猜测吗？' },
  { pair: ['ai', 'game'], title: '有证据的关卡观察员', idea: '试想：游戏结束后，得到一份能回到具体事件的游玩观察，而不只是一句“表现不错”。', experiment: '先为一个小关卡记录十条事件，只生成带事件引用的三条观察。', question: '每一条观察都能在这次游玩记录里找到证据吗？' },
  { pair: ['ai', 'words'], title: '同一段文字，两条理解路线', idea: '试想：把一段难懂的说明改写成“先看例子”和“先看原理”两个入口，让读者自己选路。', experiment: '只取一段短文，标出三个关键事实，再为两条路线分别写一个开头。', question: '换了一种讲法之后，原文的事实有没有丢失或变样？' },
  { pair: ['sound', 'game'], title: '只听声音的迷你关卡', idea: '试想：暂时关掉画面，靠距离、节奏和方向找到出口。声音本身就是地图。', experiment: '先做一个房间、一个目标和三种提示音，用键盘完成一次移动。', question: '第一次尝试的人能仅凭声音判断下一步往哪里走吗？' },
  { pair: ['sound', 'words'], title: '能被听见的边注', idea: '试想：一篇短文的边注不是更多文字，而是一段与那一句有关的声音。', experiment: '挑一段自己的文字，为三句话各录十秒声音，比较它们带来的理解。', question: '声音补充了文字之外的信息，还是只重复了原句？' },
  { pair: ['game', 'words'], title: '三句话，也能走出岔路', idea: '试想：一个只有三次选择的微型故事，每次选择都改变下一句话的语气与后果。', experiment: '先画出三个选择点，只用文字按钮完成一条可走通的分支。', question: '读者能说清自己的选择改变了什么吗？' },
] as const

function useReducedMotion() {
  const [reduced, setReduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setReduced(media.matches)
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])
  return reduced
}

function InterestMap({ active, onExplore, reduced }: { active: InterestId | null; onExplore: (id: InterestId) => void; reduced: boolean }) {
  const mapRef = useRef<HTMLDivElement>(null)
  const [paused, setPaused] = useState(false)
  const [visible, setVisible] = useState(false)
  const [pageVisible, setPageVisible] = useState(!document.hidden)
  useEffect(() => {
    const node = mapRef.current
    if (!node) return
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: .1 })
    observer.observe(node)
    const updateVisibility = () => setPageVisible(!document.hidden)
    document.addEventListener('visibilitychange', updateVisibility)
    return () => { observer.disconnect(); document.removeEventListener('visibilitychange', updateVisibility) }
  }, [])
  const moving = !paused && !reduced && visible && pageVisible

  return (
    <div className="atlas-map-shell">
      <div className="atlas-map" ref={mapRef} data-moving={moving}>
        <svg className="atlas-map-lines" viewBox="0 0 1000 400" preserveAspectRatio="none" aria-hidden="true">
          <path className="atlas-route-secondary" d="M200 96H600Q680 96 680 176V224Q680 296 800 296" />
          <path className="atlas-route-primary" d="M0 96H200C300 96 300 296 400 296S500 96 600 96S700 296 800 296H1000" />
          <path className="atlas-route-traveller" pathLength="100" d="M0 96H200C300 96 300 296 400 296S500 96 600 96S700 296 800 296H1000" />
          <path className="atlas-route-side" d="M400 296V350H530M600 96V40H725" />
          <circle cx="530" cy="350" r="4" /><circle cx="725" cy="40" r="4" />
        </svg>
        <span className="atlas-map-annotation atlas-map-annotation--top" aria-hidden="true">不同兴趣，可以在这里碰面。</span>
        <span className="atlas-map-annotation atlas-map-annotation--bottom" aria-hidden="true">不必沿着同一条路走。</span>
        {interests.map((interest) => <button type="button" key={interest.id} className={'atlas-map-stop atlas-map-stop--' + interest.id} aria-label={`探索${interest.name}，${interest.projects.length}个相关项目`} aria-pressed={active === interest.id} onClick={() => onExplore(interest.id)}>
          <span className="atlas-stop-symbol"><interest.icon size={25} strokeWidth={1.5} /></span>
          <strong>{interest.name}</strong><span>{interest.line}</span><small>{interest.projects.length} 个相关项目 <ArrowDown size={12} /></small>
        </button>)}
      </div>
      <div className="atlas-map-legend"><p><span />选一个兴趣，沿线看看作品。</p><button type="button" disabled={reduced} aria-pressed={paused || reduced} onClick={() => setPaused((value) => !value)}>{paused || reduced ? <Play size={13} /> : <Pause size={13} />}{reduced ? '静态地图' : paused ? '继续路线动画' : '暂停路线动画'}</button></div>
    </div>
  )
}

function InterestMixer() {
  const [first, setFirst] = useState<InterestId>('sound')
  const [second, setSecond] = useState<InterestId>('game')
  const [proposalIndex, setProposalIndex] = useState(3)
  const proposal = proposals[proposalIndex]
  const [revision, setRevision] = useState(0)

  function mix() {
    const index = proposals.findIndex((item) => item.pair.some((value) => value === first) && item.pair.some((value) => value === second))
    if (index >= 0) { setProposalIndex(index); setRevision((value) => value + 1) }
  }
  function another() {
    const index = (proposalIndex + 1) % proposals.length
    setFirst(proposals[index].pair[0])
    setSecond(proposals[index].pair[1])
    setProposalIndex(index)
    setRevision((value) => value + 1)
  }

  return (
    <section className="atlas-mixer" id="atlas-mixer" aria-labelledby="atlas-mixer-title">
      <div className="atlas-mixer-controls">
        <h2 id="atlas-mixer-title">如果，把两条路<br />接在一起？</h2>
        <p>挑两种兴趣，带走一个可以试试的小想法。</p>
        <div className="atlas-mixer-pair">
          <label>第一种兴趣<select aria-label="第一种兴趣" value={first} onChange={(event) => setFirst(event.target.value as InterestId)}>{interests.map((item) => <option key={item.id} value={item.id} disabled={item.id === second}>{item.name}</option>)}</select></label>
          <Shuffle size={20} aria-hidden="true" />
          <label>第二种兴趣<select aria-label="第二种兴趣" value={second} onChange={(event) => setSecond(event.target.value as InterestId)}>{interests.map((item) => <option key={item.id} value={item.id} disabled={item.id === first}>{item.name}</option>)}</select></label>
        </div>
        <button className="atlas-mix-button" type="button" onClick={mix}>接出一条新路线 <ArrowRight size={19} /></button>
      </div>
      <div className="atlas-proposal" aria-live="polite" aria-atomic="true">
        <h3>{proposal.title}</h3>
        <div className="atlas-proposal-mark"><span>灵感提案 · 试想</span><Route size={24} aria-hidden="true" /></div>
        <p>{proposal.idea}</p>
        <dl><div><dt>从这里试起</dt><dd>{proposal.experiment}</dd></div><div><dt>留一个问题</dt><dd>{proposal.question}</dd></div></dl>
        <div className="atlas-proposal-footer"><span>{revision ? '已连接这两种兴趣' : '精选组合，不是已完成的项目'}</span><button type="button" onClick={another}><RefreshCw size={14} />换一组</button></div>
      </div>
    </section>
  )
}

function ProjectText({ project }: { project: Project }) {
  return <div className="atlas-project-text"><p>{project.summary}</p>{project.id === 'comfyui-agent-studio' && <p className="atlas-project-contribution">从工作流到每张试稿都能回看参数，方便比较不同画法。</p>}<p className="atlas-project-result">{project.highlight}</p>{'evidenceNote' in project && <p className="atlas-project-evidence">{project.evidenceNote}</p>}{'detailPath' in project && <Link className="atlas-project-link" to={project.detailPath}>阅读工程案例 <ArrowUpRight size={18} /></Link>}{'sourceUrl' in project && <a className="atlas-project-link" href={project.sourceUrl} target="_blank" rel="noreferrer">项目代码 <ArrowUpRight size={18} /></a>}</div>
}

export function AtlasPage() {
  const [active, setActive] = useState<InterestId | null>(null)
  const reduced = useReducedMotion()
  const [visit, setVisit] = useState(0)
  const selected = interests.find((item) => item.id === active)
  const studio = projects.find((item) => item.id === 'comfyui-agent-studio')!
  const trace = projects.find((item) => item.id === 'gametrace-ai')!
  const separation = projects.find((item) => item.id === 'source-separation')!
  const motion = projects.find((item) => item.id === 'avatar-motion')!
  const dialogue = projects.find((item) => item.id === 'expert-audio')!
  const game = projects.find((item) => item.id === 'game-jam')!

  useEffect(() => {
    if (!active) return
    const first = interests.find((item) => item.id === active)?.projects[0]
    const target = document.getElementById('atlas-' + first)
    target?.focus({ preventScroll: true })
    target?.scrollIntoView({ behavior: reduced ? 'instant' : 'smooth', block: 'start' })
  }, [active, reduced, visit])

  function explore(id: InterestId) { setActive(id); setVisit((value) => value + 1) }
  function selectedProject(project: Project) { return Boolean(selected?.projects.some((id) => id === project.id)) }
  function stop(project: Project, word: string) { return <div className="atlas-entry-sign"><span className="atlas-entry-dot" /><span>{word}</span>{selectedProject(project) && <small>在{selected?.name}路线上</small>}</div> }

  return (
    <main className="atlas-page">
      <section className="atlas-hero" aria-labelledby="atlas-title">
        <div className="atlas-hero-heading"><h1 id="atlas-title">沿着好奇心，<br />去一个新地方。</h1><div><p>周恩泽的兴趣路线图。</p><p>在 AI、声音、游戏和文字之间，<br />把一个想法，慢慢做成可以体验的东西。</p><a href="#atlas-mixer">或者，混合两种兴趣 <Shuffle size={16} /></a></div></div>
        <InterestMap active={active} onExplore={explore} reduced={reduced} />
      </section>

      <InterestMixer />

      <section className="atlas-work" id="world-work" aria-labelledby="atlas-work-title">
        <header className="atlas-work-heading"><h2 id="atlas-work-title">路上的作品</h2><p>六个项目，沿着工具、声音与玩法相连。<br />选中的路线会突出关联作品，其他内容也留在这里。</p></header>
        <div className="atlas-route-selector"><span role="status">{selected ? `${selected.name}路线 · ${selected.projects.length} 个关联项目` : '整张地图 · 六个项目'}</span><div role="group" aria-label="作品兴趣路线"><button type="button" aria-pressed={!active} onClick={() => setActive(null)}>全部</button>{interests.map((item) => <button type="button" key={item.id} aria-pressed={active === item.id} onClick={() => explore(item.id)}>{item.name}</button>)}</div></div>
        <div className="atlas-work-trail">
          <article id={'atlas-' + studio.id} className="atlas-entry atlas-entry--studio" tabIndex={-1} data-project-id={studio.id} data-matched={selectedProject(studio)}>
            {stop(studio, '把流程接起来')}
            <div className="atlas-studio-layout"><h3>Cel<br />Frame</h3><ProjectText project={studio} /></div>
            <div className="atlas-workflow" aria-label="工作流连接：Codex、DSH、命令行与网页接入同一套 ComfyUI 工作流"><span>Codex / DSH / CLI / Web</span><ArrowRight size={19} /><strong>同一套工作流</strong><ArrowRight size={19} /><span>版本 · 参数 · 结果</span></div>
          </article>

          <article id={'atlas-' + trace.id} className="atlas-entry atlas-entry--trace" tabIndex={-1} data-project-id={trace.id} data-matched={selectedProject(trace)}>
            {stop(trace, '顺着证据找答案')}
            <div className="atlas-trace-layout"><h3>{trace.title}<span>探索让判断，<br />有据可查。</span></h3><ProjectText project={trace} /></div>
          </article>

          <div className="atlas-sound-landscape">
            <div className="atlas-sound-heading" aria-hidden="true"><span>LISTEN<br />CLOSELY.</span><svg viewBox="0 0 300 100"><path d="M0 50H38L52 30L66 70L80 12L94 88L108 35L122 65L136 5L150 95L164 25L178 75L192 38L206 62L220 20L234 80L248 40L262 60H300" /></svg></div>
            <article id={'atlas-' + separation.id} className="atlas-entry atlas-entry--separation" tabIndex={-1} data-project-id={separation.id} data-matched={selectedProject(separation)}>{stop(separation, '把混合的声音分开')}<h3>{separation.title}</h3><ProjectText project={separation} /></article>
            <article id={'atlas-' + motion.id} className="atlas-entry atlas-entry--motion" tabIndex={-1} data-project-id={motion.id} data-matched={selectedProject(motion)}>{stop(motion, '再让声音变成动作')}<h3>{motion.title}</h3><div className="atlas-motion-flow" aria-label="语音合成时先设置表情，播放时驱动口型"><span>先设置表情</span><ArrowRight size={17} /><span>播放时同步口型</span></div><ProjectText project={motion} /></article>
          </div>

          <article id={'atlas-' + dialogue.id} className="atlas-entry atlas-entry--dialogue" tabIndex={-1} data-project-id={dialogue.id} data-matched={selectedProject(dialogue)}>{stop(dialogue, '文字和声音在这里相遇')}<h3>{dialogue.title}</h3><div className="atlas-dialogue-layout"><div className="atlas-dialogue-path" aria-label="文章转化为专家对话，再合成为多声部音频"><span>一篇文章</span><ArrowDown size={18} /><span>多视角对话</span><ArrowDown size={18} /><strong>多声部音频</strong></div><ProjectText project={dialogue} /></div></article>

          <article id={'atlas-' + game.id} className="atlas-entry atlas-entry--game" tabIndex={-1} data-project-id={game.id} data-matched={selectedProject(game)}>{stop(game, '把路线变成一次游玩')}<div className="atlas-game-layout"><h3>Persona Storm<span>Game Jam</span></h3><ProjectText project={game} /></div><p className="atlas-game-end"><Gamepad2 size={22} />一段路线的终点，也可以是下一次尝试的起点。</p></article>
        </div>
        <div className="atlas-trail-end"><span aria-hidden="true" /><p>还想换条路走走？</p><a href="#atlas-title">回到兴趣地图 <ArrowUpRight size={17} /></a><Link to="/notes?category=games">读游戏笔记 <ArrowUpRight size={17} /></Link><Link to="/notes?category=study">读学习笔记 <ArrowUpRight size={17} /></Link></div>
      </section>

      <section className="atlas-about" id="world-about" aria-labelledby="atlas-about-title"><div><h2 id="atlas-about-title">画这张地图的人，<br />周恩泽。</h2><p>{profile.intro}</p><Link to="/notes">项目之外的记录 <ArrowUpRight size={18} /></Link></div><dl><div><dt>2026 — 2028</dt><dd><strong>{profile.school}</strong><span>{profile.major}</span><small>{profile.graduation}</small></dd></div><div><dt>2022 — 2026</dt><dd><strong>西交利物浦大学</strong><span>信息与计算科学 · 本科</span></dd></div><div><dt>2025.06 — 08</dt><dd><strong>苏州百智通</strong><span>LLM 应用助理工程师</span><p>参与 Dify 教育视频工作流和 MCP 工具编排，将字幕片段与结构化笔记、课程知识点关联。</p></dd></div></dl></section>
    </main>
  )
}
