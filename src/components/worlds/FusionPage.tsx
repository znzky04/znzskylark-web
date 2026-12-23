import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { Link } from 'react-router-dom'
import { ArrowDown, ArrowRight, ArrowUpRight, Pause, Play } from 'lucide-react'
import { projects } from '../../content/projects'
import { profile } from '../../content/profile'
import '../../styles/world-fusion.css'

type Project = (typeof projects)[number]
const findProject = (id: string) => projects.find(item => item.id === id)!

function SilkField({ paused, reduced }: { paused: boolean; reduced: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const settings = useRef({ paused, reduced })
  const restart = useRef<() => void>(() => {})

  useEffect(() => { settings.current = { paused, reduced }; restart.current() }, [paused, reduced])
  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')
    if (!canvas || !context) return
    let width = 0, height = 0, frame = 0, last = 0, phase = .62
    let visible = !document.hidden, inView = false, dirty = true
    let targetX = 0, targetY = 0, x = 0, y = 0
    function paint() {
      if (!context || !width || !height) return
      context.clearRect(0, 0, width, height)
      const strands = width < 600 ? 64 : 92
      const segments = width < 600 ? 130 : 180
      context.globalCompositeOperation = 'screen'
      const gradient = context.createLinearGradient(width * .12, height * .9, width * .85, height * .12)
      gradient.addColorStop(0, '#2342c4')
      gradient.addColorStop(.24, '#3d70ff')
      gradient.addColorStop(.46, '#7dbfc9')
      gradient.addColorStop(.62, '#bdeddc')
      gradient.addColorStop(.78, '#4279ed')
      gradient.addColorStop(1, '#2139a4')
      for (let line = 0; line < strands; line++) {
        const band = line / (strands - 1) * 2 - 1
        context.beginPath()
        for (let i = 0; i <= segments; i++) {
          const t = i / segments
          const envelope = Math.sin(Math.PI * t) ** .65
          const twist = t * Math.PI * 2.7 + phase * .48 + x * .45
          const centerX = width * (.12 + .76 * t) + Math.sin(t * Math.PI * 2 + phase) * width * .11
          const centerY = height * (.78 - .56 * t) + Math.sin(t * Math.PI * 2.25 + phase) * height * .19
          const spread = envelope * (1 + Math.sin(t * Math.PI + phase) * .18)
          const px = centerX + band * width * .14 * Math.sin(twist) * spread + x * width * .035
          const py = centerY + band * height * .28 * Math.cos(twist) * spread + y * height * .05 * envelope
          if (!i) context.moveTo(px, py)
          else context.lineTo(px, py)
        }
        context.strokeStyle = gradient
        context.globalAlpha = .37 + Math.abs(band) * .45
        context.lineWidth = line % 12 === 0 ? 1.35 : .7
        context.stroke()
      }
      context.globalAlpha = 1
      context.globalCompositeOperation = 'source-over'
    }
    function tick(now: number) {
      frame = 0
      if (!visible || !inView) return
      const moving = !settings.current.paused && !settings.current.reduced
      if (dirty || (moving && now - last > 31)) {
        const delta = last ? Math.min(now - last, 65) : 0
        if (moving) {
          const easing = 1 - Math.exp(-delta * .005)
          x += (targetX - x) * easing; y += (targetY - y) * easing
          phase += delta * .00016
        }
        paint(); last = now; dirty = false
      }
      if (moving) frame = requestAnimationFrame(tick)
    }
    function sync() {
      cancelAnimationFrame(frame); last = 0; dirty = true
      if (settings.current.reduced) { x = 0; y = 0 }
      if (visible && inView) frame = requestAnimationFrame(tick)
    }
    function resize() {
      if (!canvas || !context) return
      const rect = canvas.getBoundingClientRect()
      width = rect.width; height = rect.height
      const ratio = Math.min(devicePixelRatio || 1, 2)
      canvas.width = Math.round(width * ratio); canvas.height = Math.round(height * ratio)
      context.setTransform(ratio, 0, 0, ratio, 0, 0); sync()
    }
    function pointer(event: PointerEvent) {
      if (!canvas || settings.current.paused || settings.current.reduced) return
      const rect = canvas.getBoundingClientRect()
      targetX = (event.clientX - rect.left) / rect.width * 2 - 1
      targetY = (event.clientY - rect.top) / rect.height * 2 - 1
    }
    function leave() { targetX = 0; targetY = 0 }
    function visibility() { visible = !document.hidden; sync() }
    const size = new ResizeObserver(resize)
    const intersection = new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; sync() })
    size.observe(canvas); intersection.observe(canvas)
    canvas.addEventListener('pointermove', pointer, { passive: true })
    canvas.addEventListener('pointerdown', pointer, { passive: true })
    canvas.addEventListener('pointerleave', leave, { passive: true })
    canvas.addEventListener('pointercancel', leave, { passive: true })
    document.addEventListener('visibilitychange', visibility)
    restart.current = sync; resize()
    return () => {
      cancelAnimationFrame(frame); restart.current = () => {}
      size.disconnect(); intersection.disconnect()
      canvas.removeEventListener('pointermove', pointer); canvas.removeEventListener('pointerdown', pointer)
      canvas.removeEventListener('pointerleave', leave); canvas.removeEventListener('pointercancel', leave)
      document.removeEventListener('visibilitychange', visibility)
    }
  }, [])
  return <canvas className="fusion-silk" ref={canvasRef} aria-hidden="true" />
}

const workflowSteps = [
  { name: '输入', title: '同一个请求，可以从不同入口抵达。', body: 'Codex、DSH、命令行与本地工作台共用项目的工作流约定。先确定工作流、提示词、seed 与参考图，再进入校验。', fields: [['入口', 'Agent / CLI / Web'], ['请求内容', '工作流 · 提示词 · 参数'], ['可选输入', '参考图']], note: '这里展示请求的结构，不收集提示词或上传图片。' },
  { name: '约定', title: '先确认要运行的，真是这一版。', body: '注册表保存工作流 ID、版本、SHA-256 与参数绑定。提交前检查工作流内容和节点输入，在副本上写入参数。', fields: [['身份', '工作流 ID + 版本'], ['完整性', 'SHA-256'], ['映射', '参数 → 节点输入']], note: '哈希能识别内容变化，不能证明视觉质量，也不能替代插件版本核对。' },
  { name: '生成', title: '把生成交给本机，保持任务可观察。', body: '任务提交到用户管理的 ComfyUI Desktop，记录远端 prompt ID 并观察队列与状态。工作台重启后可继续查询已有任务。', fields: [['执行位置', '本机 ComfyUI Desktop'], ['观察内容', '队列 · 运行 · 完成或失败'], ['恢复依据', '远端 prompt ID + 历史']], note: '网站不连接后端。观察超时不等于远端生成已停止。' },
  { name: '记录', title: '留下结果，也留下走到结果的路。', body: '任务 manifest 留存工作流版本、哈希、参数、seed、参考图哈希、输出路径与错误。失败和未采用的结果也保留。', fields: [['版本依据', '工作流版本 + 哈希'], ['生成条件', 'prompt · 参数 · seed'], ['任务产物', '图像路径 · 状态 · 错误']], note: '记录支持追溯与比较，不承诺跨硬件、模型版本逐像素复现。' },
  { name: '验证', title: '任务完成，是验收的起点。', body: '同一角色的试稿放在一起，比一比头发、衣服和光线。再回到任务记录，查看每张图使用的参数。', fields: [['本机回归', '367 通过 / 1 跳过'], ['浏览器', '6 组通过'], ['角色试稿', '2.0 留存 21 张']], note: '2.1 RC1 · 2026.12.20。在线预览使用模拟响应，本轮没有新增出图。' },
] as const

function WorkflowExplorer() {
  const [selected, setSelected] = useState(0)
  const buttons = useRef<(HTMLButtonElement | null)[]>([])
  const step = workflowSteps[selected]
  function navigate(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let next = index
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (index + 1) % workflowSteps.length
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (index + workflowSteps.length - 1) % workflowSteps.length
    else if (event.key === 'Home') next = 0
    else if (event.key === 'End') next = workflowSteps.length - 1
    else return
    event.preventDefault(); setSelected(next); buttons.current[next]?.focus()
  }
  return <div className="fusion-explorer">
    <div className="fusion-explorer-heading"><h4>拆开一个作品。</h4><p>点选一步，看看一张图像背后的工程。<br /><span>流程示意 · 不执行在线生成</span></p></div>
    <div className="fusion-steps" role="tablist" aria-label="CelFrame 工程流程">
      {workflowSteps.map((item, index) => <button key={item.name} type="button" role="tab" id={`fusion-step-${index}`} aria-controls="fusion-step-panel" aria-selected={selected === index} tabIndex={selected === index ? 0 : -1} ref={element => { buttons.current[index] = element }} onClick={() => setSelected(index)} onKeyDown={event => navigate(event, index)}><span>{String(index + 1).padStart(2, '0')}</span>{item.name}<ArrowRight size={16} aria-hidden="true" /></button>)}
    </div>
    <div className="fusion-step-panel" id="fusion-step-panel" role="tabpanel" aria-labelledby={`fusion-step-${selected}`} tabIndex={0}>
      <div className="fusion-step-copy"><h5>{step.title}</h5><p>{step.body}</p></div>
      <dl className="fusion-step-fields">{step.fields.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
      <p className="fusion-step-note">{step.note}</p>
    </div>
  </div>
}

function Evidence({ item }: { item: Project }) {
  return <div className="fusion-evidence"><p>{item.highlight}</p>{'evidenceNote' in item && <small>{item.evidenceNote}</small>}{'sourceUrl' in item && <a className="fusion-link" href={item.sourceUrl} target="_blank" rel="noreferrer">查看源码 <ArrowUpRight size={17} /></a>}</div>
}

function TraceDiagram() {
  return <div className="fusion-trace-diagram" aria-label="重发同一请求，核对流水和余额，再做回归对照">
    <svg viewBox="0 0 700 200" preserveAspectRatio="none" fill="none" aria-hidden="true"><path d="M10 28H160C230 28 220 100 290 100H690M10 74H130C215 74 214 100 290 100M10 126H140C215 126 214 100 290 100M10 172H160C230 172 220 100 290 100" /><path d="M290 100H400C470 100 460 45 530 45H690M400 100C470 100 460 155 530 155H690" /><circle cx="290" cy="100" r="5" /><circle cx="400" cy="100" r="5" /></svg>
    <div><span>重发</span><span>流水</span><span>核对余额</span><span>回归对照</span></div>
  </div>
}

function SoundLines() {
  return <svg className="fusion-sound-lines" viewBox="0 0 760 180" fill="none" aria-hidden="true">{Array.from({ length: 27 }, (_, line) => {
    const points = Array.from({ length: 111 }, (_, n) => {
      const t = n / 110
      return `${n ? 'L' : 'M'}${t * 760},${90 + Math.sin(t * Math.PI * 5 + line * .12) * Math.sin(t * Math.PI) * (15 + line * 1.8)}`
    }).join(' ')
    return <path key={line} d={points} />
  })}</svg>
}

export function FusionPage() {
  const [paused, setPaused] = useState(false)
  const [reduced, setReduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setReduced(media.matches)
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])
  const comfy = findProject('comfyui-agent-studio'), trace = findProject('gametrace-ai'), avatar = findProject('avatar-motion')
  const audio = findProject('expert-audio'), separation = findProject('source-separation'), game = findProject('game-jam')
  return <main className="fusion-page" data-still={paused || reduced}>
    <section className="fusion-hero" aria-labelledby="fusion-title">
      <div className="fusion-hero-name"><h1 id="fusion-title" lang="en">ENZE<br /><span>ZHOU.</span></h1><p>周恩泽<span>AI 应用 / 声音 / 交互</span></p></div>
      <div className="fusion-hero-art"><SilkField paused={paused} reduced={reduced} /><div className="fusion-field-controls"><span>{reduced ? '丝带线场 · 静态' : '移动或轻触，改变线场的走向'}</span><button type="button" onClick={() => setPaused(value => !value)} disabled={reduced} aria-pressed={paused || reduced} aria-label={reduced ? '线场已根据系统偏好静止' : paused ? '继续丝带动效' : '暂停丝带动效'}>{paused || reduced ? <Play size={14} /> : <Pause size={14} />}{reduced ? '静态' : paused ? '继续' : '暂停'}</button></div></div>
      <div className="fusion-hero-bottom"><p>把想法做成<br /><strong>能被体验的东西。</strong></p><a href="#world-work">进入作品 <ArrowDown size={22} /></a><span>杜克大学<br />电子与计算机工程 · 人工智能</span></div>
    </section>

    <section className="fusion-work" id="world-work" aria-labelledby="fusion-work-title">
      <div className="fusion-work-intro"><h2 id="fusion-work-title">想法之后，<br />还有很多<span>动手的事。</span></h2><p>工作流、声音、游戏和角色。<br />这里放着我把兴趣做成系统的几次尝试。</p></div>
      <article className="fusion-comfy">
        <div className="fusion-comfy-heading"><h3 lang="en">Cel<br /><span>Frame</span></h3><div><p>{comfy.purpose}</p><p>从工作流到每张试稿都能回看参数，方便比较不同画法。</p><Link className="fusion-link" to="/projects/comfyui-agent-studio">完整工程案例 <ArrowUpRight size={19} /></Link></div></div>
        <WorkflowExplorer />
        <div className="fusion-comfy-foot"><p>{comfy.highlight}<small>{'evidenceNote' in comfy ? comfy.evidenceNote : ''}</small></p></div>
      </article>
    </section>

    <section className="fusion-response" aria-labelledby="fusion-response-title">
      <div className="fusion-response-inner">
        <h2 id="fusion-response-title">读懂信号。<span>让它回应。</span></h2>
        <article className="fusion-trace"><div className="fusion-trace-title"><h3 lang="en">Game<span>Trace</span> AI</h3><p>{trace.purpose}</p></div><TraceDiagram /><div className="fusion-trace-copy"><p>{trace.summary}</p><Evidence item={trace} /></div></article>
        <article className="fusion-avatar"><div className="fusion-avatar-heading"><div className="fusion-avatar-type" aria-hidden="true"><span>VOICE</span><ArrowRight strokeWidth={1.25} /><span>EXPRESSION</span></div><h3>声音发生，<br />角色有了表情。</h3></div><div className="fusion-avatar-copy"><p className="fusion-project-title">{avatar.title}</p><p>{avatar.summary}</p><Evidence item={avatar} /></div></article>
      </div>
    </section>

    <section className="fusion-audio" aria-labelledby="fusion-audio-title">
      <div className="fusion-audio-inner"><div className="fusion-audio-title"><h2 id="fusion-audio-title" lang="en">SOUND<br /><span>TAKES SHAPE.</span></h2><SoundLines /></div><p className="fusion-audio-intro">声音可以被拆开，<br />也可以被重新组织。</p><div className="fusion-audio-projects"><article><h3>{audio.title}</h3><p>{audio.summary}</p><Evidence item={audio} /></article><article><h3>{separation.title}</h3><p>{separation.summary}</p><Evidence item={separation} /></article></div></div>
    </section>

    <article className="fusion-game"><div className="fusion-game-title"><h3 lang="en">PERSONA<br /><span>STORM.</span></h3><p>Game Jam</p></div><div className="fusion-game-copy"><h4>把系统，变成可玩的体验。</h4><p>{game.summary}</p><Evidence item={game} /></div></article>

    <section className="fusion-about" id="world-about" aria-labelledby="fusion-about-title"><h2 id="fusion-about-title">好奇心很宽，<br /><span>每一步要具体。</span></h2><div className="fusion-about-copy"><p>{profile.intro}</p><dl><div><dt>2026 — 2028</dt><dd>{profile.school}<span>{profile.major}<br />{profile.graduation}</span></dd></div><div><dt>2022 — 2026</dt><dd>西交利物浦大学<span>信息与计算科学</span></dd></div></dl><p className="fusion-internship">2025.06 — 08 · 苏州百智通，LLM 应用助理工程师。参与 Dify 教育视频工作流与 MCP 工具编排。</p><Link className="fusion-link" to="/notes">学习与日常，继续记录 <ArrowUpRight size={18} /></Link></div></section>
  </main>
}
