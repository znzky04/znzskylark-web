import type { PropsWithChildren } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import { AudioControl } from '../layout/AudioControl'
import { BrandMark } from '../chromatic/BrandMark'
import { PetGate } from '../pet/PetGate'
import { rememberReadingPosition } from './readingPosition'
import '../../styles/synthesis.css'

export function SynthesisFrame({ children }: PropsWithChildren) {
  return <div className="syn-shell" onClickCapture={rememberReadingPosition}>
    <a className="skip-link" href="#synthesis-main">跳到内容</a>
    <header className="syn-header">
      <a className="syn-brand" href="#synthesis-main" aria-label="ZNZSKYLARK 返回开场"><BrandMark /><span>ZNZSKYLARK</span></a>
      <nav aria-label="主导航">
        <a href="#world-work">作品</a><a href="#synthesis-writing">记录</a><a href="#world-about">关于</a>
      </nav>
      <AudioControl />
    </header>
    <div data-route-content id="synthesis-main" tabIndex={-1}>{children}</div>
    <PetGate />
    <footer className="syn-footer">
      <nav aria-label="查看原版设计"><span>原版设计</span>
        <Link to="/worlds/original">保留版</Link><Link to="/worlds/fusion">Fusion</Link>
        <Link to="/worlds/atlas">Atlas</Link><Link to="/worlds/radio">Radio</Link>
      </nav>
      <div><small>© 2026 周恩泽 · 借助 AI 完成开发</small><Link to="/notes/author">写作区 <ArrowUpRight size={14}/></Link></div>
    </footer>
  </div>
}
