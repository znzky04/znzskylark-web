import { useEffect, type RefObject } from 'react'
import { useLocation } from 'react-router-dom'
import './pet-perch.css'

const sections: ReadonlyArray<readonly [string, number]> = [
  ['.syo', 1], ['#synthesis-explore', .51], ['#synthesis-sound', .78],
  ['#world-work', .57], ['#synthesis-writing', .77], ['#world-about', .55],
  ['.journal-cover', .81], ['.journal-catalog', .60], ['.notes-article', .66],
]
const controls = 'header, a[href], button, input, select, textarea, summary, [role="button"], [role="slider"], .radio-door-scene, .syo-iris, .notes-paper'
const gap = 18

export function usePetPerch(
  ref: RefObject<HTMLDivElement | null>,
  enabled: boolean,
  place: (point: { x: number; y: number }) => void,
) {
  const { pathname, search } = useLocation()
  useEffect(() => {
    const pet = ref.current
    const content = document.querySelector<HTMLElement>('[data-route-content]')
    if (!enabled || !pet || !content) return
    if (pathname !== '/' && !pathname.startsWith('/notes')) return
    let timer = 0

    function settle() {
      if (!pet || !content || pet.matches(':hover, :focus-within') || document.hidden) return
      const probe = window.innerHeight * .45
      const section = sections.find(([selector]) => {
        const bounds = content.querySelector(selector)?.getBoundingClientRect()
        return bounds && bounds.top <= probe && bounds.bottom > probe
      })
      if (!section) return

      const width = pet.offsetWidth, height = pet.offsetHeight
      const x = document.documentElement.clientWidth - width - gap
      const bottom = window.innerHeight - height - gap
      if (bottom < gap || x < gap) return
      const preferred = Math.round(gap + (bottom - gap) * section[1])

      // Search the right margin for an interval tall enough for the whole pet.
      // The range also protects links which span more than one line.
      const occupied: { start: number; end: number }[] = []
      for (const item of document.querySelectorAll<HTMLElement>(controls)) {
        if (pet.contains(item) || item.closest('[hidden], .pet-companion')) continue
        for (const rect of item.getClientRects()) {
          // The ring uses a square at the center of a wider transparent canvas.
          const inset = item.matches('.syo-iris') ? Math.max(0, (rect.width - rect.height) / 2) : 0
          if (!rect.width || !rect.height || rect.right - inset <= x - 8 || rect.left + inset >= x + width + 8) continue
          if (rect.bottom < 0 || rect.top > window.innerHeight) continue
          occupied.push({ start: Math.floor(rect.top - height - 8), end: Math.ceil(rect.bottom + 8) })
        }
      }
      const candidates = [preferred, gap, bottom, ...occupied.flatMap(r => [r.start, r.end])]
      candidates.sort((a, b) => Math.abs(preferred - a) - Math.abs(preferred - b))
      const y = candidates.find(candidate => candidate >= gap && candidate <= bottom
        && occupied.every(r => candidate <= r.start || candidate >= r.end))
      if (y === undefined) return
      const current = pet.getBoundingClientRect()
      if (Math.abs(current.left - x) + Math.abs(current.top - y) < 2) return
      pet.dataset.huiPerch = 'true'
      place({ x, y })
    }

    function queue() {
      window.clearTimeout(timer)
      timer = window.setTimeout(settle, 180)
    }
    const resize = new ResizeObserver(queue)
    resize.observe(content)
    window.addEventListener('scroll', queue, { passive: true })
    window.addEventListener('resize', queue)
    pet.addEventListener('pointerleave', queue)
    pet.addEventListener('focusout', queue)
    queue()
    return () => {
      window.clearTimeout(timer)
      resize.disconnect()
      window.removeEventListener('scroll', queue)
      window.removeEventListener('resize', queue)
      pet.removeEventListener('pointerleave', queue)
      pet.removeEventListener('focusout', queue)
      delete pet.dataset.huiPerch
    }
  }, [enabled, pathname, search, ref, place])
}
