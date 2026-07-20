import type { CSSProperties, PropsWithChildren } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { Code2, Mail, Music2 } from 'lucide-react'
import { siteConfig } from '../src/content/site'
import { CommitGridWord } from '../src/components/home/CommitGridWord'
import { MagneticPointer } from '../src/components/layout/MagneticPointer'
import { PixelTrail } from '../src/components/layout/PixelTrail'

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
            <span className="grid h-9 w-9 place-items-center rounded-full border border-[var(--gold)] bg-[#0b1b1e] text-[var(--gold)]">
              鏄?
            </span>
            <span className="hidden sm:block">
              <span className="sr-only">ZNZ</span>
              <CommitGridWord text="ZNZ" />
            </span>
          </Link>

          <div className="flex min-w-0 items-center gap-1 text-xs text-[var(--muted)] sm:gap-2 sm:text-sm">
            <NavLink className={({ isActive }) => navClass(isActive)} to="/">
              棣栭〉
            </NavLink>
            <NavLink className={({ isActive }) => navClass(isActive)} to="/notes">
              璁板綍绌洪棿
            </NavLink>
            <a className="hidden rounded-full px-3 py-2 transition hover:text-[var(--ink)] sm:inline-flex" href={siteConfig.links.github}>
              GitHub
            </a>
          </div>
        </nav>
      </header>

      {children}

      <footer className="relative z-10 mx-auto flex max-w-6xl flex-col gap-4 px-5 pb-10 pt-16 text-sm text-[var(--muted)] sm:flex-row sm:items-center sm:justify-between">
        <p>漏 2026 鍛ㄦ仼娉?路 涓汉绌洪棿 V2</p>
        <div className="flex flex-wrap items-center gap-3">
          <a className="inline-flex items-center gap-2 transition hover:text-[var(--ink)]" href={siteConfig.links.github}>
            <Code2 size={16} /> GitHub
          </a>
          <a className="inline-flex items-center gap-2 transition hover:text-[var(--ink)]" href={siteConfig.links.email}>
            <Mail size={16} /> Email
          </a>
          <span className="inline-flex items-center gap-2 text-[var(--gold)]">
            <Music2 size={16} /> 闊充箰璺緞鍙浛鎹?
          </span>
        </div>
      </footer>
    </div>
  )
}

function navClass(isActive: boolean) {
  return [
    'rounded-full px-3 py-2 transition',
    isActive ? 'bg-[rgba(244,198,106,0.16)] text-[var(--ink)]' : 'hover:bg-white/5 hover:text-[var(--ink)]',
  ].join(' ')
}
