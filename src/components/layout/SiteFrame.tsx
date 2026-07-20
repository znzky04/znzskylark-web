import type { CSSProperties, PropsWithChildren } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Code2, Mail, Music2 } from 'lucide-react'
import { siteConfig } from '../../content/site'
import { CommitGridWord } from '../home/CommitGridWord'
import { NavDock } from '../ui/NavDock'
import { MagneticPointer } from './MagneticPointer'
import { PixelTrail } from './PixelTrail'
import { AudioControl } from './AudioControl'

export function SiteFrame({ children }: PropsWithChildren) {
  const location = useLocation()
  const isNotes = location.pathname.startsWith('/notes')
  const background = isNotes ? siteConfig.notesBackground : siteConfig.homeBackground

  return (
    <div
      className={`scene-shell ${isNotes ? 'notes-scene' : 'home-anime-scene'}`}
      style={{ '--site-bg': `url(${background})` } as CSSProperties}
    >
      {!isNotes ? (
        <div className="anime-bg-effects" aria-hidden="true">
          <div className="alche-light-field">
            <div className="alche-rotating-letter">Z</div>
          </div>
          <div className="alche-spectrum-field" />
          <div className="alche-noise-veil" />
        </div>
      ) : null}

      <PixelTrail
        gridSize={82}
        trailSize={0.036}
        maxAge={180}
        interpolate={7}
        color="#fff7e8"
        gooeyFilter={{ id: 'site-pixel-goo-filter', strength: 0.9 }}
      />
      <MagneticPointer />

      <header className="fixed left-0 right-0 top-0 z-50 px-4 py-4">
        <nav className="mx-auto flex max-w-6xl items-center justify-between gap-2 rounded-full border border-[var(--line)] bg-[#071316]/72 px-3 py-3 shadow-[0_14px_50px_rgba(0,0,0,0.24)] backdrop-blur-xl sm:px-4">
          <Link to="/" className="flex items-center gap-3 font-semibold">
            <span className="grid h-9 w-9 place-items-center overflow-hidden rounded-full border border-[var(--gold)] bg-[#0b1b1e]">
              <img src="/brand/znz-cosmic-mark.svg" alt="" className="h-8 w-8" />
            </span>
            <span className="hidden sm:block">
              <span className="sr-only">ZNZ</span>
              <CommitGridWord text="ZNZ" />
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

      <footer className="relative z-10 mx-auto flex max-w-6xl flex-col gap-4 px-5 pb-10 pt-16 text-sm text-[var(--muted)] sm:flex-row sm:items-center sm:justify-between">
        <p>© 2026 znzskylark</p>
        <div className="flex flex-wrap items-center gap-3">
          <a className="inline-flex items-center gap-2 transition hover:text-[var(--ink)]" href={siteConfig.links.github}>
            <Code2 size={16} /> GitHub
          </a>
          <a className="inline-flex items-center gap-2 transition hover:text-[var(--ink)]" href={siteConfig.links.email}>
            <Mail size={16} /> 19962171153@163.com
          </a>
          <span className="inline-flex items-center gap-2 text-[var(--gold)]">
            <Music2 size={16} /> Cosmetic (Instrumental)
          </span>
        </div>
      </footer>
    </div>
  )
}
