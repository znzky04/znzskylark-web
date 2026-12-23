import { ArrowLeft, ArrowUp, Bookmark, Disc3, EyeOff, Headphones, Pause, Search, SkipForward, X } from 'lucide-react'
import { lazy, Suspense, useEffect, useId, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useAudioRuntime } from '../audio/audioRuntime'
import { PetActionWheel, type ActionWheelProps } from './PetActionWheel'
import { bookmarkHere, clearBookmark, useReadingBookmark } from './readingBookmark'
import './pet-guide.css'

const PetGuide = lazy(() => import('./PetGuide'))
const PetSavedBookmark = lazy(() => import('./PetSavedBookmark'))

export function PetCompanionPanel({ id, panelRef, trigger, position, open, onOpenChange, close, onHideMobile, onTop, ...wheelProps }: ActionWheelProps & {
  id: string
  panelRef: RefObject<HTMLDivElement | null>
  trigger: RefObject<HTMLButtonElement | null>
  position: { x: number; y: number }
  open: boolean
  onOpenChange: (open: boolean) => void
  close: () => void
  onHideMobile?: () => void
  onTop: () => void
}) {
  const location = useLocation()
  const audio = useAudioRuntime()
  const mark = useReadingBookmark()
  const [status, setStatus] = useState('')
  const [articleReady, setArticleReady] = useState(false)
  const [guideOpen, setGuideOpen] = useState(false)
  const [wheelOpen, setWheelOpen] = useState(false)
  const wheelToggle = useRef<HTMLButtonElement>(null)
  const wheelId = useId()
  const guideId = useId()
  const native = 'showPopover' in HTMLElement.prototype

  useEffect(() => {
    if (!open) { setGuideOpen(false); setWheelOpen(false); return }
    setStatus('')
    const root = document.querySelector('[data-route-content]')
    const check = () => setArticleReady(!location.pathname.startsWith('/notes/reflections/') && Boolean(root?.querySelector('.notes-article-body .content-prose > *')))
    check()
    const observer = new MutationObserver(check)
    if (root) observer.observe(root, { childList: true, subtree: true })
    return () => observer.disconnect()
  }, [open, location.pathname])

  useLayoutEffect(() => {
    const panel = panelRef.current
    const button = trigger.current
    if (!open || !panel || !button) return
    const place = () => {
      const gap = 10
      const viewport = window.visualViewport
      const viewportTop = viewport?.offsetTop ?? 0
      const viewportLeft = viewport?.offsetLeft ?? 0
      const viewportBottom = viewportTop + (viewport?.height ?? innerHeight)
      const viewportRight = viewportLeft + (viewport?.width ?? innerWidth)
      panel.style.maxWidth = Math.max(1, viewportRight - viewportLeft - 2 * gap) + 'px'
      if (!panel.offsetWidth || !panel.offsetHeight) return
      const box = button.getBoundingClientRect()
      const roomAbove = box.top - viewportTop - 2 * gap
      const roomBelow = viewportBottom - box.bottom - 2 * gap
      const fitsRight = viewportRight - box.right >= panel.offsetWidth + 2 * gap
      const fitsLeft = box.left - viewportLeft >= panel.offsetWidth + 2 * gap
      const fullHeight = panel.scrollHeight + panel.offsetHeight - panel.clientHeight
      const useSide = (fitsRight || fitsLeft) &&
        (innerWidth >= 900 || Math.max(roomAbove, roomBelow) < fullHeight)
      const useAbove = roomAbove >= fullHeight || roomAbove >= roomBelow
      const maxHeight = useSide ? viewportBottom - viewportTop - 2 * gap : useAbove ? roomAbove : roomBelow
      panel.style.maxHeight = Math.max(1, maxHeight) + 'px'
      const left = fitsRight ? box.right + gap : box.left - gap - panel.offsetWidth
      let top = box.bottom - panel.offsetHeight
      if (!useSide) top = useAbove ? box.top - panel.offsetHeight - gap : box.bottom + gap
      panel.style.left = Math.max(viewportLeft + gap, Math.min(left, viewportRight - panel.offsetWidth - gap)) + 'px'
      panel.style.top = Math.max(viewportTop + gap, Math.min(top, viewportBottom - panel.offsetHeight - gap)) + 'px'
    }
    place()
    const size = new ResizeObserver(place)
    size.observe(panel)
    window.addEventListener('resize', place)
    window.visualViewport?.addEventListener('resize', place)
    window.visualViewport?.addEventListener('scroll', place)
    return () => {
      size.disconnect()
      window.removeEventListener('resize', place)
      window.visualViewport?.removeEventListener('resize', place)
      window.visualViewport?.removeEventListener('scroll', place)
    }
  }, [open, wheelOpen, guideOpen, trigger, panelRef, position])

  useEffect(() => {
    if (!open || native) return
    const outside = (event: PointerEvent) => {
      if (event.target instanceof Node && !panelRef.current?.contains(event.target) && !trigger.current?.contains(event.target)) onOpenChange(false)
    }
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') close() }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', escape)
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', escape) }
  }, [open, native, panelRef, trigger, onOpenChange, close])

  function save() {
    try {
      const next = bookmarkHere()
      if (next) {
        setStatus('夹好啦，下次从这一段接着读。')
        if (!wheelProps.reducedMotion && !wheelProps.queuedAction && wheelProps.activeGesture !== 'bow') {
          wheelProps.onChooseAction('bow')
        }
      }
    } catch { setStatus('这次没能保存书签，请检查浏览器的本地存储设置。') }
  }
  function clear() {
    try { clearBookmark(); setStatus('书签已取下。') }
    catch { setStatus('取下书签失败，请重试。') }
  }

  return <div ref={panelRef} id={id} className="pet-companion hui-companion" popover={native ? 'auto' : undefined}
    data-open={open} hidden={!native && !open} role="region" aria-label="惠的对话" onToggle={event => onOpenChange(event.newState === 'open')}
    onKeyDown={event => {
      if (wheelOpen && event.key === 'Escape') {
        event.preventDefault()
        event.stopPropagation()
        setWheelOpen(false)
        wheelToggle.current?.focus()
      }
    }}>
    <div className="pet-companion__head">
      <strong>{wheelOpen ? '动作轮盘' : '惠'}</strong>
      <button type="button" className="hui-wheel-toggle" ref={wheelToggle} aria-expanded={wheelOpen}
        aria-controls={wheelId} onClick={() => setWheelOpen(value => !value)}>
        {wheelOpen ? <><ArrowLeft size={15}/>返回对话</> : <><Disc3 size={16}/>动作轮盘</>}
      </button>
      <button type="button" aria-label="收起对话" onClick={close}><X size={17}/></button>
    </div>
    <div id={wheelId} hidden={!wheelOpen}>{wheelOpen && <PetActionWheel {...wheelProps} />}</div>
    <div hidden={wheelOpen}>
    <p className="pet-companion__line">{articleReady ? '读到哪里了？我替你夹张书签。' : location.pathname === '/projects/comfyui-agent-studio' ? '在看 CelFrame 呀。还想找哪件作品？' : location.pathname.startsWith('/notes') ? '想读哪一篇？我帮你找。' : '嗨，要一起听首歌吗？'}</p>
    <div className="hui-player"><button type="button" className="pet-companion__action" onClick={async () => {
      try { await audio.toggle(); setStatus('') } catch { setStatus('音乐暂时无法播放，请重试。') }
    }}>{audio.playing ? <Pause size={16}/> : <Headphones size={16}/>}<span>{audio.playing ? '暂停音乐' : '一起听歌'}<small>{audio.track.label}</small></span></button>
      <button type="button" aria-label="切换下一首背景音乐" title="下一首" onClick={() => { audio.next(); setStatus('') }}><SkipForward size={16}/></button>
    </div>
    {articleReady && <button type="button" className="pet-companion__action" onClick={save}><Bookmark size={16}/>夹在这里</button>}
    {open && mark && <Suspense fallback={null}><PetSavedBookmark saved={mark} close={close} clear={clear} /></Suspense>}
    <button type="button" className="pet-companion__action" aria-expanded={guideOpen} aria-controls={guideId} onClick={() => setGuideOpen(v => !v)}><Search size={16}/>搜站内 · 问惠</button>
    <div id={guideId} hidden={!guideOpen}>{open && guideOpen && <Suspense fallback={<p role="status">正在打开站内索引…</p>}><PetGuide close={close} /></Suspense>}</div>
    <nav className="hui-shortcuts" aria-label="惠的快捷导航">
      <Link reloadDocument to="/#work" onClick={close}>作品</Link>
      <Link to="/notes" onClick={close}>记录</Link>
      <Link reloadDocument to="/#bio" onClick={close}>关于</Link>
    </nav>
    {onHideMobile && <div className="pet-companion__tools">
      <button type="button" onClick={() => { close(); onTop() }}><ArrowUp size={14}/>回到顶部</button>
      <button type="button" onClick={onHideMobile} aria-label="暂时隐藏惠"><EyeOff size={14}/>收起惠</button>
    </div>}
    {status && <p className="pet-companion__status" role="status">{status}</p>}
    </div>
  </div>
}
