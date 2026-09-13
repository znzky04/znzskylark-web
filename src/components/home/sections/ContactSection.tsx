import { Code2, Mail, RadioTower } from 'lucide-react'
import { siteConfig } from '../../../content/site'

export function ContactSection() {
  return (
    <section className="signal-terminus" aria-labelledby="contact-title">
      <div className="signal-terminus__radar" aria-hidden="true">
        <span /><span /><span /><i />
      </div>
      <div className="signal-terminus__copy">
        <RadioTower size={24} aria-hidden="true" />
        <span>SIGNAL CHANNEL · OPEN</span>
        <h2 id="contact-title">保持联络</h2>
      </div>
      <div className="signal-terminus__links">
        <a href={siteConfig.links.github} target="_blank" rel="noreferrer" data-magnetic>
          <Code2 size={19} aria-hidden="true" />
          <span>GitHub</span>
          <strong>查看代码与项目</strong>
        </a>
        <a href={siteConfig.links.email} data-magnetic>
          <Mail size={19} aria-hidden="true" />
          <span>Email</span>
          <strong>19962171153@163.com</strong>
        </a>
      </div>
    </section>
  )
}
