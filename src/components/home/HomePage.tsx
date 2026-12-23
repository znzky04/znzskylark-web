import { useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import { profile } from '../../content/profile'
import { projects } from '../../content/projects'
import { SignalOpening } from './SignalOpening'

export function HomePage() {
  const location = useLocation()
  const featured = projects.find((project) => project.id === 'comfyui-agent-studio')!

  useEffect(() => {
    const target = location.hash === '#notes-gateway' ? 'site-notes-link' : location.hash.slice(1)
    if (target) document.getElementById(target)?.scrollIntoView({ behavior: 'instant' })
  }, [location.hash])

  return (
    <main className="atelier-home">
      <SignalOpening />
      <section className="work-section page-width" id="projects" aria-labelledby="work-title">
        <div className="section-heading">
          <h2 id="work-title"><span lang="en">SELECTED<br />WORKS</span><small>作品 / 01—06</small></h2>
          <p>AI 应用、声音与游戏。<br />从想法到可以运行的系统。</p>
        </div>
        <article className={'featured-work' + (location.state?.project === featured.id ? ' is-selected' : '')}>
          <div className="featured-work-heading">
            <span className="work-index">01 / 工程案例</span>
            <h3 lang="en">Cel<br />Frame<span aria-hidden="true">↗</span></h3>
          </div>
          <div className="featured-work-copy">
            <p className="featured-purpose">{featured.purpose}</p>
            <p>从工作流到每张试稿都能回看参数，方便比较不同画法。</p>
            <p className="featured-result">{featured.highlight}</p>
            <small className="work-caption">{featured.evidenceNote}</small>
            <Link to="/projects/comfyui-agent-studio" className="featured-case-link">阅读工程案例 <ArrowUpRight size={24} /></Link>
          </div>
        </article>
        <div className="project-list">
          {projects.filter((project) => project.id !== featured.id).map((project, index) => (
            <article className="project-row" key={project.id} id={'project-' + project.id}>
              <span className="work-index">0{index + 2}</span>
              <h3>{project.title}</h3>
              <div className="project-description">
                <p>{project.summary}</p>
                <p className="project-highlight">{project.highlight}</p>
                {'evidenceNote' in project && <small className="project-evidence">{project.evidenceNote}</small>}
                {'sourceUrl' in project && <a className="text-link" href={project.sourceUrl} target="_blank" rel="noreferrer">项目代码 <ArrowUpRight size={17} /></a>}
              </div>
            </article>
          ))}
        </div>
      </section>
      <section className="about-section" id="profile" aria-labelledby="profile-title">
        <div className="page-width about-layout">
          <div className="about-intro">
            <p className="section-kicker" lang="en">A LITTLE CONTEXT</p>
            <h2 id="profile-title">关于<br /><span>周恩泽。</span></h2>
            <p>目前在杜克大学学习 AI。<br />喜欢声音、游戏，以及让角色动起来的技术。</p>
          </div>
          <div className="about-history">
            <dl className="education-list">
              <div><dt>2026 — 2028</dt><dd><strong>{profile.school}</strong><span>{profile.major}</span><small>{profile.graduation}</small></dd></div>
              <div><dt>2022 — 2026</dt><dd><strong>西交利物浦大学</strong><span>信息与计算科学 · 本科</span></dd></div>
            </dl>
            <div className="experience-copy">
              <span className="experience-date">2025.06 — 08 / 苏州百智通</span>
              <h3>LLM 应用助理工程师</h3>
              <p>参与 Dify 教育视频工作流和 MCP 工具编排，将字幕片段与结构化笔记、课程知识点关联。</p>
            </div>
          </div>
        </div>
      </section>
    </main>
  )
}
