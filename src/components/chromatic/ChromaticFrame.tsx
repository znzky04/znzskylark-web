import { useRef, useState, type PropsWithChildren } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { ArrowLeft, ArrowUpRight, Menu, X } from 'lucide-react'
import { AudioControl } from '../layout/AudioControl'
import { siteConfig } from '../../content/site'
import { ContactLinks } from '../layout/ContactLinks'
import { BrandMark, type BrandVariant } from './BrandMark'
import '../../styles/chromatic-frame.css'

const chromaticDirections = [
  { id: 'flux', name: 'FLUX', label: '电光流体', description: '深黑、电蓝与橙色。连续的流体场和宽幅工程画面，让作品像一场现场演出。' },
  { id: 'pulse', name: 'PULSE', label: '撞色声场', description: '朱红、钴蓝与亮粉。唱片、波形与错位排印，把作品编成一组动态海报。' },
  { id: 'prism', name: 'PRISM', label: '棱镜展厅', description: '紫罗兰、靛蓝与薄荷。可旋转的立体雕塑与有纵深的展台，让项目各有空间。' },
] as const

export function ChromaticFrame({ children }: PropsWithChildren) {
  const location = useLocation()
  const variant = (chromaticDirections.find(d => location.pathname.endsWith('/' + d.id))?.id || 'flux') as BrandVariant
  const [open, setOpen] = useState(false)
  const menuButton = useRef<HTMLButtonElement>(null)
  const isMarks = location.pathname === '/explore/marks'
  return (
    <div className={'chromatic-shell chromatic-shell--' + variant}>
      <a className="skip-link" href="#chromatic-content">跳到内容</a>
      <header className="chroma-header">
        <div className="chroma-comparison" aria-label="设计方案对照">
          <span className="chroma-comparison-label">设计试映</span>
          <nav aria-label="切换设计方案">{chromaticDirections.map((d, i) => <NavLink key={d.id} to={'/explore/' + d.id} onClick={() => setOpen(false)}><span>{String.fromCharCode(65 + i)}</span> {d.name}</NavLink>)}</nav>
          <Link className="chroma-original" to="/worlds/original"><ArrowLeft size={13} /> 保留版</Link>
          <NavLink className="chroma-marks-link" to="/explore/marks">标志方案</NavLink>
        </div>
        <div className="chroma-site-nav">
          <Link to={'/explore/' + variant} className="chroma-wordmark" aria-label="ZNZSKYLARK 方案首页" onClick={() => setOpen(false)}><BrandMark variant={variant} /> <span>ZNZSKYLARK</span></Link>
          <button type="button" ref={menuButton} className="chroma-menu" aria-label={open ? '关闭导航' : '打开导航'} aria-controls="chroma-nav" aria-expanded={open} onClick={() => setOpen(v => !v)} onKeyDown={event=>{if(event.key==='Escape'){setOpen(false);menuButton.current?.focus()}}}>{open ? <X size={21} /> : <Menu size={21} />}</button>
          <nav id="chroma-nav" className={open ? 'is-open' : ''} aria-label="网站导航" onClick={() => setOpen(false)} onKeyDown={e => {if(e.key === 'Escape'){setOpen(false);menuButton.current?.focus()}}}>
            <Link to={isMarks ? '/explore/flux#lab-work' : '#lab-work'}>作品</Link><Link to="/notes">记录</Link><Link to={isMarks ? '/explore/flux#lab-about' : '#lab-about'}>关于</Link>
          </nav>
          <AudioControl />
        </div>
      </header>
      <div id="chromatic-content" data-route-content tabIndex={-1}>{children}</div>
      <footer className="chroma-footer">
        <div><BrandMark variant={variant} /><span>周恩泽 / ENZE ZHOU</span></div>
        <ContactLinks iconSize={18} />
        <a href={siteConfig.links.github} target="_blank" rel="noreferrer">GitHub <ArrowUpRight size={18} /></a>
        <p>© 2026 周恩泽 · 借助 AI 完成开发</p><Link to="/notes/author">写作区 <ArrowUpRight size={14} /></Link>
      </footer>
    </div>
  )
}

export function MarksPage() {
  const names = ['掠翼 / SWEEP', '折翼 / FOLD', '晶羽 / FACET']
  const descriptions = ['把向上掠过的飞鸟和流动的笔画合在一起，适合电光与流体。', '从 Z 的折线出发，用一个向前的翼尖打破矩形，适合撞色海报。', '以羽翼、负形和切面组成对称轮廓，适合空间与折射。']
  return <main className="chroma-marks"><h1>让飞鸟，成为标志。</h1><p>三个可缩放的矢量方案，分别放在对应网站的左上角。下面同时检查大图和小尺寸。</p><div className="chroma-mark-options">{chromaticDirections.map((d,i) => <section className={'chroma-mark-option chroma-mark-option--'+d.id} key={d.id}><div className="chroma-mark-hero"><BrandMark variant={d.id} /></div><h2>{names[i]}</h2><p>{descriptions[i]}</p><div className="chroma-mark-sizes"><BrandMark variant={d.id}/><BrandMark variant={d.id}/><BrandMark variant={d.id}/><span>24 / 40 / 64 px</span></div><Link to={'/explore/'+d.id}>在 {d.name} 里看 <ArrowUpRight size={18}/></Link></section>)}</div></main>
}
