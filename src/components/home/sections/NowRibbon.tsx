import { AnimatePresence, motion } from 'motion/react'
import { nowSignals } from '../../../content/home'

type NowRibbonProps = {
  activeIndex: number
  onSelect: (index: number) => void
}

export function NowRibbon({ activeIndex, onSelect }: NowRibbonProps) {
  const signal = nowSignals[activeIndex]

  return (
    <div className="now-constellation" aria-label="最近状态">
      <svg className="now-constellation__paths" viewBox="0 0 460 190" aria-hidden="true">
        <path d="M24 144L143 72L271 118L432 38" />
        <path d="M143 72L214 22L271 118" />
      </svg>
      <div className="now-constellation__nodes">
        {nowSignals.map((item, index) => (
          <button
            key={item.label}
            type="button"
            className={`now-constellation__node now-constellation__node--${item.tone} ${index === activeIndex ? 'is-active' : ''}`}
            onClick={() => onSelect(index)}
            aria-label={`${item.label}：${item.value}`}
            aria-pressed={index === activeIndex}
            data-magnetic
          >
            <span aria-hidden="true" />
          </button>
        ))}
      </div>
      <AnimatePresence mode="wait">
        <motion.div
          key={signal.label}
          className={`now-constellation__signal now-constellation__signal--${signal.tone}`}
          initial={{ opacity: 0, y: 14, filter: 'blur(8px)' }}
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          exit={{ opacity: 0, y: -10, filter: 'blur(7px)' }}
          transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
        >
          <span>{signal.label}</span>
          <strong>{signal.value}</strong>
        </motion.div>
      </AnimatePresence>
    </div>
  )
}
