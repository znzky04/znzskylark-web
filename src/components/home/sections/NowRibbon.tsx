import { AnimatePresence, motion } from 'motion/react'
import { nowSignals } from '../../../content/home'

export function NowRibbon({ activeIndex }: { activeIndex: number }) {
  const signal = nowSignals[activeIndex]

  return (
    <div className="now-ribbon" aria-live="polite">
      <span className="now-ribbon__pulse" aria-hidden="true" />
      <AnimatePresence mode="wait">
        <motion.div
          key={signal.label}
          className={`now-ribbon__item now-ribbon__item--${signal.tone}`}
          initial={{ opacity: 0, y: 13, filter: 'blur(6px)' }}
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          exit={{ opacity: 0, y: -12, filter: 'blur(6px)' }}
          transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
        >
          <span>{signal.label}</span>
          <strong>{signal.value}</strong>
        </motion.div>
      </AnimatePresence>
      <small>MOVE TO TUNE</small>
    </div>
  )
}
