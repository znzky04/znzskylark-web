import { Link } from 'react-router-dom'
import { ArrowRight, ArrowUpRight } from 'lucide-react'
import { profile } from '../../content/profile'
import { projects } from '../../content/projects'
import { siteConfig } from '../../content/site'
import { ContactLinks } from '../layout/ContactLinks'
import { useNotesLibrary } from '../../lib/useNotesLibrary'
import { SynthesisOpening } from './SynthesisOpening'
import { SynthesisExplore } from './SynthesisExplore'
import { SynthesisSound } from './SynthesisSound'

const focusOrder: Array<typeof projects[number]['id']> = [
  'avatar-motion', 'game-jam', 'expert-audio', 'source-separation', 'gametrace-ai', 'comfyui-agent-studio',
]

function Writing() {
  const [lead, ...others] = useNotesLibrary().slice(0, 3)
  const introduction = lead?.source === 'seed' ? lead.summary : lead?.plainText.trim().split(/\r?\n/, 1)[0]
  return <section className="syn-notes syn-pad" id="synthesis-writing" aria-labelledby="syn-notes-title">
    <div className="syn-rule"><h2 id="syn-notes-title">最近的记录</h2><Link className="syn-inline" to="/notes">全部记录 <ArrowRight size={18}/></Link></div>
    {lead && <div className="syn-notes-spread">
      <Link className="syn-lead-note" to={`/notes/${lead.category}/${lead.slug}`}>
        <div className="syn-note-date"><span>{lead.categoryLabel}</span><time dateTime={lead.date}>{lead.date.replaceAll('-', '.')}</time></div>
        <h3>{lead.title}<ArrowUpRight aria-hidden="true"/></h3>{introduction && <p>{introduction}</p>}
      </Link>
      <div className="syn-note-index">{others.map(note => <Link key={`${note.category}/${note.slug}`} to={`/notes/${note.category}/${note.slug}`}>
        <div className="syn-note-date"><span>{note.categoryLabel}</span><time dateTime={note.date}>{note.date.replaceAll('-', '.')}</time></div>
        <h3>{note.title} <ArrowUpRight size={18} aria-hidden="true"/></h3>
      </Link>)}</div>
    </div>}
  </section>
}

function VoicePrint() {
  return <svg className="syn-voiceprint" viewBox="0 0 370 180" fill="none" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
    {Array.from({ length: 29 }, (_, i) => {
      const a = i / 28
      return <path key={i} d={`M -10 ${100+a*11} C 58 ${90+a*18}, 84 ${-29+a*144}, 147 ${74+a*7} S 210 ${151-a*187}, 260 ${71+a*47} S 316 ${157-a*118}, 380 ${88+a*12}`}/>
    })}
  </svg>
}

function Works() {
  return <section className="syn-work syn-pad" id="world-work" aria-labelledby="syn-work-title">
    <div className="syn-works-title"><h2 id="syn-work-title">做过的项目</h2></div>
    <div className="syn-work-list">
      {focusOrder.map(id => {
        const project = projects.find(item => item.id === id)!
        const Icon = project.icon
        return <article className={`syn-project syn-project--${id}`} key={id} id={`project-${id}`}>
          {id === 'avatar-motion' && <VoicePrint/>}
          <div className="syn-project-top"><Icon size={23} aria-hidden="true"/><span>{project.keywords.slice(0,3).join(' / ')}</span></div>
          <h3>{id === 'game-jam' ? <><span lang="en">Persona<br/>Storm</span>Game Jam</> : project.title}</h3><p>{project.summary}</p>
          <div className="syn-project-foot"><strong>{project.highlight}</strong>
            <div className="syn-project-links">
              {'detailPath' in project && <Link to={project.detailPath}>读案例 <ArrowRight size={16}/></Link>}
              {'sourceUrl' in project && <a href={project.sourceUrl} target="_blank" rel="noreferrer">源码 <ArrowUpRight size={16}/></a>}
            </div>
          </div>
          {'evidenceNote' in project && <small>{project.evidenceNote}</small>}
        </article>
      })}
    </div>
  </section>
}

function About() {
  return <section className="syn-about syn-pad" id="world-about" aria-labelledby="syn-about-title">
    <div><h2 id="syn-about-title">我是<br/><span>周恩泽。</span></h2><p>在杜克读电子与计算机工程。喜欢声音、游戏，以及让角色动起来的技术。</p></div>
    <div className="syn-about-detail">
      <dl>
        <div><dt>2026 — 2028</dt><dd><strong>{profile.school}</strong><span>{profile.major}，{profile.graduation}。</span></dd></div>
        <div><dt>2022 — 2026</dt><dd><strong>西交利物浦大学</strong><span>信息与计算科学本科</span></dd></div>
        <div><dt>2025.06 — 08</dt><dd><strong>苏州百智通</strong><span>LLM 应用助理工程师，参与教育视频和课程知识点工作流的搭建。</span></dd></div>
      </dl>
      <div className="syn-contact"><ContactLinks iconSize={21} />
        <a href={siteConfig.links.github} target="_blank" rel="noreferrer">GitHub <ArrowUpRight size={19}/></a></div>
    </div>
  </section>
}

export default function SynthesisPage() {
  return <main><SynthesisOpening/><SynthesisExplore/><SynthesisSound/><Works/><Writing/><About/></main>
}
