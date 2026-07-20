import { GraduationCap, Languages, MapPin, Radar } from 'lucide-react'
import { motion } from 'motion/react'
import { profile } from '../../../content/profile'
import { FaultText } from '../../ui/FaultText'
import { HolographicPanel } from '../../ui/HolographicPanel'

const identityRows = [
  { icon: MapPin, label: '学校', value: profile.school },
  { icon: GraduationCap, label: '专业', value: profile.major },
  { icon: Languages, label: '语言', value: profile.ielts },
  { icon: Radar, label: '方向', value: profile.focus.join(' / ') },
]

export function ProfileStrip() {
  return (
    <section id="profile" className="relative px-5 py-16">
      <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[0.62fr_1fr] lg:items-start">
        <motion.div
          initial={{ opacity: 0, x: -28 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, margin: '-120px' }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="sticky top-28 hidden lg:block"
        >
          <p className="profile-signal-kicker">identity track</p>
          <h2 className="profile-signal-title">
            <FaultText>Profile Signal</FaultText>
          </h2>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 32, scale: 0.985 }}
          whileInView={{ opacity: 1, y: 0, scale: 1 }}
          viewport={{ once: true, margin: '-120px' }}
          transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
        >
          <HolographicPanel className="stage-frame profile-panel overflow-hidden rounded-[34px]">
            <div className="system-scanline opacity-20" />
            <div className="grid border-b border-[var(--line)] text-sm text-[var(--muted)] sm:grid-cols-3">
              <p className="border-b border-[var(--line)] px-6 py-5 sm:border-b-0 sm:border-r">Identity file</p>
              <p className="border-b border-[var(--line)] px-6 py-5 sm:border-b-0 sm:border-r">Readable, not resume-heavy</p>
              <p className="px-6 py-5">Updated for V2</p>
            </div>

            <div>
              {identityRows.map(({ icon: Icon, label, value }, index) => (
                <motion.div
                  key={label}
                  initial={{ opacity: 0, x: 24 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  whileHover={{ x: 8, backgroundColor: 'rgba(255,255,255,0.075)' }}
                  viewport={{ once: true, margin: '-100px' }}
                  transition={{ duration: 0.5, delay: index * 0.08, ease: [0.22, 1, 0.36, 1] }}
                  className="project-row profile-row grid gap-4 px-6 py-6 sm:grid-cols-[80px_56px_1fr] sm:items-center"
                >
                  <span className="text-sm text-[rgba(255,247,232,0.48)]">0{index + 1}</span>
                  <span className="profile-icon grid h-12 w-12 place-items-center rounded-full bg-white/7 text-[var(--gold)]">
                    <Icon size={20} />
                  </span>
                  <div>
                    <p className="text-sm text-[var(--muted)]">{label}</p>
                    <p className="mt-1 text-xl font-black leading-tight">{value}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </HolographicPanel>
        </motion.div>
      </div>
    </section>
  )
}
