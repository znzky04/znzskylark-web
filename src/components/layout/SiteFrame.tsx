import { useRef, useState, type PropsWithChildren } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { ArrowUpRight, Menu, X } from 'lucide-react'
import { siteConfig } from '../../content/site'
import { ContactLinks } from './ContactLinks'
import { AudioControl } from './AudioControl'
import { PetGate } from '../pet/PetGate'
import { BrandMark } from '../chromatic/BrandMark'
import '../../styles/synthesis-inner.css'

export function SiteFrame({ children }: PropsWithChildren) {
  const { pathname } = useLocation()
  const [journalPetSlot, setJournalPetSlot] = useState<HTMLSpanElement | null>(null)
  if (/^\/worlds\/original\/?$/.test(pathname)) return <RetainedFrame>{children}</RetainedFrame>

  return (
    <div className="syn-shell syn-inner">
      <a className="skip-link" href="#main-content">跳到内容</a>
      <header className="syn-header">
        <Link className="syn-brand" reloadDocument to="/" aria-label="ZNZSKYLARK 返回首页"><BrandMark /><span>ZNZSKYLARK</span></Link>
        {pathname.startsWith('/notes') && <span className="journal-pet-slot" ref={setJournalPetSlot} />}
        <nav aria-label="主导航">
          <Link reloadDocument to="/#work">作品</Link>
          <NavLink to="/notes" id="site-notes-link">记录</NavLink>
          <Link reloadDocument to="/#bio">关于</Link>
        </nav>
        <AudioControl />
      </header>
      <div id="main-content" data-route-content tabIndex={-1}>{children}</div>
      <PetGate journalHeader={journalPetSlot} />
      <footer className="syn-footer" id="contact">
        <nav aria-label="联系周恩泽"><span>保持联系</span><ContactLinks iconSize={15} /><a href={siteConfig.links.github} target="_blank" rel="noreferrer">GitHub <ArrowUpRight size={15} /></a></nav>
        <div><small>© 2026 周恩泽 · 借助 AI 完成开发</small><Link to="/notes/author">留言与站主配对 <ArrowUpRight size={14} /></Link></div>
      </footer>
    </div>
  )
}

function RetainedFrame({ children }: PropsWithChildren) {
  const [menuOpen, setMenuOpen] = useState(false)
  const menuButton = useRef<HTMLButtonElement>(null)
  return (
    <div className="atelier-shell">
      <a className="skip-link" href="#main-content">跳到内容</a>
      <header className="masthead">
        <Link reloadDocument to="/" className="wordmark" aria-label="ZNZSKYLARK 返回首页" onClick={() => setMenuOpen(false)}><span aria-hidden="true" className="wordmark-symbol">✳</span> ZNZSKYLARK</Link>
        <button ref={menuButton} className="menu-toggle" type="button" aria-label={menuOpen ? '关闭导航' : '打开导航'} aria-expanded={menuOpen} aria-controls="primary-nav" onClick={() => setMenuOpen(!menuOpen)} onKeyDown={(event) => { if (event.key === 'Escape') { setMenuOpen(false); menuButton.current?.focus() } }}>{menuOpen ? <X size={22} /> : <Menu size={22} />}</button>
        <nav id="primary-nav" className={'primary-nav' + (menuOpen ? ' is-open' : '')} aria-label="主导航" onClick={() => setMenuOpen(false)} onKeyDown={(event) => { if (event.key === 'Escape') { setMenuOpen(false); menuButton.current?.focus() } }}>
          <Link to="/worlds/original#projects">作品</Link><NavLink to="/notes" id="site-notes-link">记录</NavLink><Link to="/worlds/original#profile">关于</Link>
        </nav>
        <AudioControl />
      </header>
      <div id="main-content" data-route-content tabIndex={-1}>{children}</div>
      <PetGate />
      <footer className="atelier-footer" id="contact">
        <div className="footer-contact"><span>保持联系</span><ContactLinks iconSize={20} /><a href={siteConfig.links.github} target="_blank" rel="noreferrer">GitHub <ArrowUpRight size={20} /></a></div>
        <div className="footer-colophon"><p>© 2026 周恩泽 <span>本站借助 AI 完成开发</span></p><Link to="/notes/author">留言与站主配对 <ArrowUpRight size={14} /></Link></div>
      </footer>
    </div>
  )
}
