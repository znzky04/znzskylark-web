import { motion } from 'motion/react'
import type { CSSProperties } from 'react'
import { GraduationCap, Languages, MapPin, Orbit, Sparkles } from 'lucide-react'
import { profile } from '../../../content/profile'
import { projects } from '../../../content/projects'

const identityRows = [
  { icon: MapPin, label: '学校', value: profile.school },
  { icon: GraduationCap, label: '专业', value: profile.major },
  { icon: Orbit, label: '毕业', value: profile.graduation },
  { icon: Languages, label: '语言', value: profile.ielts },
] as const

const skills = [...new Set(projects.flatMap((project) => [...project.keywords]))]

export function ProfileStrip() {
  return (
    <section id="profile" className="profile-atlas" aria-labelledby="profile-title">
      <div className="profile-atlas__backdrop" aria-hidden="true">
        <img src="/images/larkhesia/profile-anime-v2.webp" alt="" loading="lazy" />
      </div>
      <div className="profile-atlas__veil" aria-hidden="true" />

      <div className="profile-atlas__inner">
        <motion.header
          className="profile-atlas__heading"
          initial={{ opacity: 0, y: 36 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-15%' }}
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
        >
          <span>IDENTITY CONSTELLATION</span>
          <h2 id="profile-title">{profile.name}</h2>
          <p>{profile.intro}</p>
        </motion.header>

        <div className="profile-atlas__map">
          <div className="profile-atlas__orbit">
            <span /><span /><span />
            <i />

            <motion.div
              className="profile-atlas__focus"
              initial={{ opacity: 0, scale: 0.88 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true, margin: '-12%' }}
              transition={{ duration: 0.74, ease: [0.22, 1, 0.36, 1] }}
            >
              <Sparkles size={22} aria-hidden="true" />
              {profile.focus.map((item, index) => (
                <span key={item} style={{ '--focus-index': index } as CSSProperties}>{item}</span>
              ))}
            </motion.div>
          </div>

          <div className="profile-atlas__identity">
            {identityRows.map(({ icon: Icon, label, value }, index) => (
              <motion.div
                key={label}
                className="profile-atlas__row"
                initial={{ opacity: 0, x: -24 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, margin: '-10%' }}
                transition={{ duration: 0.58, delay: index * 0.08, ease: [0.22, 1, 0.36, 1] }}
              >
                <span className="profile-atlas__row-index">0{index + 1}</span>
                <Icon size={20} aria-hidden="true" />
                <span>{label}</span>
                <strong>{value}</strong>
              </motion.div>
            ))}
          </div>

          <div className="profile-atlas__skills" aria-label="项目技能">
            {skills.map((skill, index) => (
              <motion.span
                key={skill}
                className="profile-atlas__skill"
                style={{ '--skill-index': index } as CSSProperties}
                initial={{ opacity: 0, scale: 0.4 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.42, delay: 0.12 + index * 0.035 }}
              >
                {skill}
              </motion.span>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
