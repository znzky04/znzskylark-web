import { Code2, Mail } from 'lucide-react'
import { siteConfig } from '../../../content/site'

export function ContactSection() {
  return (
    <section className="px-5 py-14">
      <div className="mx-auto grid max-w-7xl gap-8 border-t border-[var(--line)] pt-10 lg:grid-cols-[1fr_auto] lg:items-end">
        <div>
          <p className="text-sm uppercase tracking-[0.24em] text-[var(--gold)]">Contact</p>
          <h2 className="balanced mt-4 max-w-3xl text-4xl font-black leading-[0.95] tracking-[-0.045em] sm:text-6xl">
            后续内容会继续长在这个系统里。
          </h2>
        </div>
        <div className="flex flex-wrap gap-3">
          <a className="inline-flex items-center gap-2 rounded-full bg-[var(--ink)] px-5 py-3 font-semibold text-[#071316]" href={siteConfig.links.github}>
            <Code2 size={18} /> GitHub
          </a>
          <a className="inline-flex items-center gap-2 rounded-full border border-[var(--line)] px-5 py-3 font-semibold text-[var(--ink)] transition hover:border-[var(--gold)]" href={siteConfig.links.email}>
            <Mail size={18} /> 19962171153@163.com
          </a>
        </div>
      </div>
    </section>
  )
}
