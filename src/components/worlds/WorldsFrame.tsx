import { useRef, useState, type PropsWithChildren } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { ArrowUpRight, Menu, X } from 'lucide-react'
import { AudioControl } from '../layout/AudioControl'
import { BrandMark } from '../chromatic/BrandMark'
import { siteConfig } from '../../content/site'
import { ContactLinks } from '../layout/ContactLinks'
import '../../styles/world-frame.css'

const worlds = [{id:'fusion',title:'融合 · FUSION'}, {id:'radio',title:'电台 · RADIO'}, {id:'atlas',title:'地图 · ATLAS'}] as const

export function WorldsFrame({children}:PropsWithChildren) {
  const location = useLocation()
  const variant = worlds.find(world => location.pathname.endsWith('/'+world.id))?.id || 'fusion'
  const [open,setOpen] = useState(false)
  const menu = useRef<HTMLButtonElement>(null)
  const isIdeas = location.pathname === '/worlds/ideas'
  return <div className={'world-shell world-shell--'+variant}>
    <a className="skip-link" href="#world-content">跳到内容</a>
    <header className="world-header">
      <div className="world-switcher">
        <nav aria-label="切换新方案">{worlds.map(world => <NavLink key={world.id} to={'/worlds/'+world.id} onClick={()=>setOpen(false)}>{world.title}</NavLink>)}</nav>
        <Link to="/explore/flux">上一轮 A/B/C</Link>
        <Link to="/">四版合奏</Link>
        <NavLink to="/worlds/ideas" onClick={()=>setOpen(false)}>主页想法</NavLink>
      </div>
      <div className="world-navigation">
        <Link to={'/worlds/'+variant} className="world-brand" aria-label="ZNZSKYLARK 方案首页" onClick={()=>setOpen(false)}><BrandMark variant="flux" /><span>ZNZSKYLARK</span></Link>
        <button ref={menu} className="world-menu" type="button" aria-expanded={open} aria-controls="world-nav" aria-label={open?'关闭导航':'打开导航'} onClick={()=>setOpen(value=>!value)} onKeyDown={event=>{if(event.key==='Escape'){setOpen(false);menu.current?.focus()}}}>{open?<X size={21}/>:<Menu size={21}/>}</button>
        <nav id="world-nav" className={open?'is-open':''} aria-label="网站导航" onClick={()=>setOpen(false)} onKeyDown={event=>{if(event.key==='Escape'){setOpen(false);menu.current?.focus()}}}>
          <Link to={isIdeas?'/worlds/fusion#world-work':'#world-work'}>作品</Link>
          <Link to="/notes">记录</Link>
          <Link to={isIdeas?'/worlds/fusion#world-about':'#world-about'}>关于</Link>
        </nav>
        <AudioControl />
      </div>
    </header>
    <div id="world-content" data-route-content tabIndex={-1}>{children}</div>
    <footer className="world-footer">
      <div><BrandMark variant="flux"/><span>周恩泽 / ENZE ZHOU</span></div>
      <ContactLinks iconSize={17} />
      <a href={siteConfig.links.github} target="_blank" rel="noreferrer">GitHub <ArrowUpRight size={17}/></a>
      <p>© 2026 周恩泽 · 借助 AI 完成开发</p>
      <Link to="/worlds/original">保留版首页</Link><Link to="/notes/author">写作区</Link>
    </footer>
  </div>
}

const ideas = [
  {title:'把网站当成一件乐器',lead:'来访的人可以留下十秒钟的节奏，而不必先读完你的介绍。',body:'让声音成为可触摸的材料：编一小段节拍、换两种音色，再走进声音与游戏项目。以后可以加入经你选定的原创采样，逐步形成一个属于你的声音签名。',state:'这轮已做：八步节奏织机',link:'/worlds/radio',action:'去编一段节奏'},
  {title:'把兴趣之间的路画出来',lead:'从“我喜欢声音，也喜欢游戏”走向“这两件事碰到一起会发生什么”。',body:'访客选两个兴趣，就得到一条创作命题和相关作品。它可以是一张持续生长的个人地图；新项目、新文章有自己的位置，也有通往别处的路。',state:'这轮已做：兴趣地图与命题混合器',link:'/worlds/atlas',action:'混合两个兴趣'},
  {title:'让一个作品打开给人看',lead:'不只看结果，还能走进输入、选择、失败和验证。',body:'首页拿出一个可拆解的作品，让访客改变观察角度：工作流如何约定，结果如何留痕，哪些证据还不够。用很小的交互讲清楚真实的工程判断。',state:'这轮已做：五步流程观察器',link:'/worlds/fusion',action:'拆开一个作品'},
  {title:'不成功作品的美术馆',lead:'把“没有奏效”的那一次做成有意思的展品。',body:'一张未采用的角色图、一段错误口型、一次诊断误判，配上你的判断与后续修改。价值来自你为什么放弃它；公开前需要你选定真实案例与可展示素材。',state:'提案 · 等待真实失败记录与素材选择'},
  {title:'只属于你的十秒电影',lead:'首页不是永远不变的封面，而是一段短、完整、有主张的片头。',body:'把角色、声音与排印编成十秒钟的可跳过场景。进入后留下相同的色彩和节奏，正文与片头属于同一个世界。适合在角色方向确定后制作。',state:'提案 · 需要角色和声音方向确定'},
  {title:'给未来自己的时间胶囊',lead:'每个阶段只留下一个问题，而不是一整页动态流水账。',body:'例如“怎样让虚拟人说话时更像在思考？”从问题出发串起当时的实验、后来改变的看法和下一次尝试。由你写下真实的问题，首页只露出最值得继续追问的一个。',state:'提案 · 需要你的问题与阶段记录'},
  {title:'在你的网站里留下一个痕迹',lead:'访客用颜色、短节奏或一个选择参与，而不只是给你点赞。',body:'可以先做仅保留在访客自己设备的小印记；如果以后决定开放公共墙，再设计审核、隐私与保留期限。参与要有美感，也不能变成噪声。',state:'提案 · 本轮没有开放公共留言或收集访客内容'},
  {title:'一份带批注的灵感选集',lead:'不是“推荐十个链接”，而是让人看见你到底在意什么。',body:'每期只选三个片段：一个声音、一种游戏机制、一处角色设计，写下它们为什么让你停下来。用你的判断形成内容，图片和音频则采用获准素材或原站链接。',state:'提案 · 需要你亲自选定内容，不能代编偏好'},
]

export function WorldIdeasPage() {
  return <main className="world-ideas">
    <header><h1>让人愿意<br/><span>多停留一会儿。</span></h1><p>作品证明你做过什么。声音、问题、选择和实验，让人开始认识你。这里有三种已经能体验的尝试，以及五个可以继续生长的方向。</p></header>
    <div className="world-ideas-index">{ideas.map((idea,index)=><a href={'#idea-'+index} key={idea.title}>{idea.title}<ArrowUpRight size={14}/></a>)}</div>
    <div className="world-idea-essays">{ideas.map((idea,index)=><section id={'idea-'+index} key={idea.title}><h2>{idea.title}</h2><div><p className="world-idea-lead">{idea.lead}</p><p>{idea.body}</p><small>{idea.state}</small>{idea.link&&<Link to={idea.link}>{idea.action}<ArrowUpRight size={20}/></Link>}</div></section>)}</div>
  </main>
}
