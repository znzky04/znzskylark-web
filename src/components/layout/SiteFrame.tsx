import type { CSSProperties, PropsWithChildren } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Code2, Mail } from 'lucide-react'
import { siteConfig } from '../../content/site'
import { CommitGridWord } from '../home/CommitGridWord'
import { NavDock } from '../ui/NavDock'
import { MagneticPointer } from './MagneticPointer'
import { AudioControl } from './AudioControl'

export function SiteFrame({ children }: PropsWithChildren) {
  const location = useLocation()
  const isNotes = location.pathname.startsWith('/notes')
  const background = isNotes ? siteConfig.notesBackground : siteConfig.homeBackground

  return (
    <div
      className={`scene-shell larkhesia-shell ${isNotes ? 'notes-scene' : 'home-scene'}`}
      style={{ '--site-bg': `url(${background})` } as CSSProperties}
    >
      <MagneticPointer />

      <header className="site-header">
        <nav className="site-nav" aria-label="主导航">
          <Link to="/" className="site-brand" aria-label="返回首页" data-magnetic>
            <span className="site-brand__mark" aria-hidden="true">
              <img src="/brand/znz-cosmic-mark.svg" alt="" />
            </span>
            <span className="site-brand__word" aria-hidden="true">
              <CommitGridWord text="ZNZSKYLARK" />
            </span>
          </Link>

          <NavDock
            items={[
              { label: '首页', to: '/' },
              { label: '记录空间', to: '/notes' },
              { label: 'GitHub', href: siteConfig.links.github },
            ]}
          />
        </nav>
      </header>

      {children}
      <AudioControl />

      <footer className="site-footer">
        <div className="site-footer__world" aria-label="LARKHESIA 拉克希亚">
          <span>LARKHESIA</span>
          <small>拉克希亚</small>
        </div>
        <p>© 2026 znzskylark</p>
        <div className="site-footer__links">
          <a href={siteConfig.links.github} target="_blank" rel="noreferrer" data-magnetic>
            <Code2 size={16} aria-hidden="true" /> GitHub
          </a>
          <a href={siteConfig.links.email} data-magnetic>
            <Mail size={16} aria-hidden="true" /> 19962171153@163.com
          </a>
        </div>
      </footer>
    </div>
  )
}
