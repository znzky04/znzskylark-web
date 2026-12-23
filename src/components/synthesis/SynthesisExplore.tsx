import { useState } from 'react'
import { ArrowDownRight, CornerDownRight, Orbit, AudioLines, Gamepad2, Feather } from 'lucide-react'

const routes = [
  { id: 'ai', label: 'AI', display: 'SIGNAL', icon: Orbit, title: '一句话，怎样让角色开口？', text: '从音素到口型，再到语调带来的表情与点头。沿着一段声音，走进我的虚拟角色毕业设计。', href: '#project-avatar-motion', link: '看语音驱动的角色' },
  { id: 'sound', label: '声音', display: 'WAVE', icon: AudioLines, title: '借你一只耳机', text: '从书签听一段伴奏，推上房门，再听听哪些声音留了下来。', href: '#synthesis-sound', link: '去私人电台' },
  { id: 'games', label: '游戏', display: 'PLAY', icon: Gamepad2, title: '游戏在哪一刻活了起来？', text: 'Persona Storm 的玩法、事件、界面和音效一起构成了这场 Game Jam。项目之外，还有那些当时做决定的瞬间。', href: '#project-game-jam', link: '看 Persona Storm' },
  { id: 'writing', label: '文字', display: 'TYPE', icon: Feather, title: '技术以外，什么值得记下？', text: '换过的背景、做游戏时的决定，还有一段很难用参数形容的听感。它们都留在记录里。', href: '#synthesis-writing', link: '翻开记录' },
] as const

type RouteId = typeof routes[number]['id']

// A family of offset contours gives each interest a distinct print.
const contours: Record<RouteId, (t: number) => string> = {
  ai: t => `M -20 ${250-t*65} C ${170+t*32} ${300-t*85}, ${90-t*56} ${30+t*195}, ${246+t*26} ${63+t*70} S ${252-t*176} ${360-t*98}, ${393+t*20} ${259-t*51} S ${446+t*58} ${73+t*71}, 632 ${99+t*48}`,
  sound: t => `M -20 ${155+t*42} Q ${96-t*26} ${157+t*42}, 132 ${146+t*46} T ${196+t*12} ${61+t*48} Q 225 ${-40+t*136}, 264 ${205+t*29} T ${338+t*21} ${130-t*58} T 414 ${152+t*56} T 486 ${148+t*43} T 632 ${155+t*42}`,
  games: t => `M -20 ${285-t*45} L ${92-t*48} ${285-t*45} L ${196-t*50} ${179-t*45} H ${283-t*50} L ${366-t*50} ${95-t*45} H ${474-t*40} L ${408-t*45} ${161-t*43} H ${535-t*50} L 635 ${62-t*45}`,
  writing: t => `M -20 ${283-t*6} C ${122+t*31} ${258-t*99}, ${228-t*89} ${-90+t*65}, ${126+t*43} ${201-t*81} S ${248+t*43} ${2+t*33}, ${242+t*46} ${136+t*57} S ${446-t*26} ${92-t*32}, ${413+t*26} ${143-t*38} S 508 ${60+t*66}, 635 ${85+t*37}`,
}
const routePaths = routes.map(route => Array.from({ length: 33 }, (_, i) => contours[route.id](i / 32)))
const storageKey = 'larkhesia:synthesis-interest'
function initialInterest() {
  try { return routes.findIndex(route => route.id === sessionStorage.getItem(storageKey)) }
  catch { return 0 }
}

export function SynthesisExplore() {
  const [index, setIndex] = useState(() => Math.max(0, initialInterest()))
  const route = routes[index]
  function choose(next: number) {
    setIndex(next)
    try { sessionStorage.setItem(storageKey, routes[next].id) } catch { /* The selector also works without browser storage. */ }
  }
  return <section id="synthesis-explore" className="syn-atlas syn-pad" aria-labelledby="syn-atlas-title" data-interest={route.id}>
    <div className="syn-atlas-heading"><h2 id="syn-atlas-title">兴趣地图</h2>
      <fieldset className="syn-stations"><legend className="sr-only">选择兴趣路线</legend>{routes.map(({ id, label, icon: Icon }, i) =>
        <label key={id}><input type="radio" name="syn-interest" value={id} checked={index === i} onChange={() => choose(i)}/>
          <span><Icon size={17} aria-hidden="true"/>{label}</span></label>
      )}</fieldset>
    </div>
    <div className="syn-map-spread">
      <figure className="syn-map-plate" aria-hidden="true" key={route.id}>
        <b lang="en">{route.display}</b>
        <svg viewBox="0 0 610 330" preserveAspectRatio="none" fill="none">
          {routePaths[index].map((d,i) => <path d={d} key={i} className={i === 16 ? 'syn-map-spine' : ''}/>)}
        </svg>
        <div className="syn-register"><i/><i/><i/><i/></div>
      </figure>
      <div className="syn-map-copy" aria-live="polite" aria-atomic="true">
        <CornerDownRight size={32} aria-hidden="true"/><h3>{route.title}</h3><p>{route.text}</p>
        <a className="syn-action" href={route.href}>{route.link}<ArrowDownRight size={20}/></a>
      </div>
    </div>
  </section>
}
