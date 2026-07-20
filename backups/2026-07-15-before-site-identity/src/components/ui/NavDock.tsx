import { useMemo, useRef } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { motion, useMotionValue, useSpring, useTransform } from 'motion/react'
import type { MotionValue } from 'motion/react'

type NavDockItem =
  | {
      label: string
      to: string
      href?: never
    }
  | {
      label: string
      href: string
      to?: never
    }

type NavDockProps = {
  items: NavDockItem[]
}

const spring = { mass: 0.12, stiffness: 170, damping: 15 }

export function NavDock({ items }: NavDockProps) {
  const mouseX = useMotionValue(Infinity)
  const location = useLocation()

  return (
    <motion.div
      className="nav-dock"
      onMouseMove={(event) => mouseX.set(event.pageX)}
      onMouseLeave={() => mouseX.set(Infinity)}
      role="toolbar"
      aria-label="Primary navigation"
    >
      {items.map((item) => {
        const active = item.to ? location.pathname === item.to || (item.to === '/notes' && location.pathname.startsWith('/notes')) : false
        return <NavDockButton key={item.label} item={item} active={active} mouseX={mouseX} />
      })}
    </motion.div>
  )
}

function NavDockButton({
  item,
  active,
  mouseX,
}: {
  item: NavDockItem
  active: boolean
  mouseX: MotionValue<number>
}) {
  const ref = useRef<HTMLDivElement | null>(null)
  const mouseDistance = useTransform(mouseX, (value) => {
    const rect = ref.current?.getBoundingClientRect()
    if (!rect) return Infinity
    return value - rect.left - rect.width / 2
  })
  const width = useSpring(useTransform(mouseDistance, [-150, 0, 150], [72, 98, 72]), spring)
  const y = useSpring(useTransform(mouseDistance, [-150, 0, 150], [0, -5, 0]), spring)
  const scale = useSpring(useTransform(mouseDistance, [-150, 0, 150], [1, 1.08, 1]), spring)
  const className = useMemo(() => ['nav-dock__item', active ? 'nav-dock__item--active' : ''].join(' '), [active])

  const content = (
    <motion.span ref={ref} className={className} style={{ width, y, scale }}>
      {item.label}
    </motion.span>
  )

  if ('href' in item) {
    return (
      <a href={item.href} className="nav-dock__link">
        {content}
      </a>
    )
  }

  return (
    <NavLink to={item.to} className="nav-dock__link">
      {content}
    </NavLink>
  )
}
