import { createContext, useContext, useEffect, useState, type Dispatch, type PropsWithChildren, type SetStateAction } from 'react'
import { useLocation } from 'react-router-dom'
import { noteCategories, siteConfig } from '../../content/site'

type Metadata = { title: string; description?: string; robots?: string }
type PageOverride = Metadata & { pathname: string }
const MetadataContext = createContext<Dispatch<SetStateAction<PageOverride | undefined>> | null>(null)

const pages: Record<string, Metadata> = {
  '/worlds/original': { title: '保留版首页 · 周恩泽' },
  '/': { title: siteConfig.seo.title, description: siteConfig.seo.description },
  '/projects': { title: '作品' },
  '/projects/comfyui-agent-studio': { title: 'CelFrame · 动漫角色工作台', description: 'CelFrame 的角色试稿、参数对照、版本验证和旧版工作流。' },
  '/notes': { title: '记录', description: '周恩泽的学习笔记、日记随笔、游戏笔记与追番感受。' },
  '/notes/new': { title: '写一篇记录', description: '在本机撰写和保存记录。', robots: 'noindex, follow' },
  '/notes/author': { title: '写作区', description: '公开留言或配对站主设备。', robots: 'noindex, follow' },
  '/worlds/fusion': { title: '融合 · FUSION', description: '用程序绘图和可拆解的工程案例，认识周恩泽的 AI、声音与游戏项目。' },
  '/worlds/radio': { title: '电台 · RADIO', description: '周恩泽的个人电台：背景音乐、八步节奏实验与声音、游戏和 AI 项目。' },
  '/worlds/atlas': { title: '地图 · ATLAS', description: '沿着声音、游戏、AI 与角色的兴趣地图，探索周恩泽的项目与创作命题。' },
  '/worlds/ideas': { title: '主页想法', description: '个人网站的互动尝试、创作提案与待探索的问题。' },
  '/explore/flux': { title: '电光流体 · FLUX', description: '以流体、工程案例与声音实验呈现周恩泽的个人项目。' },
  '/explore/pulse': { title: '撞色声场 · PULSE', description: '以唱片、波形和动态排印探索周恩泽的声音、游戏与 AI 项目。' },
  '/explore/prism': { title: '棱镜展厅 · PRISM', description: '在立体雕塑与空间展台之间，探索周恩泽的个人项目。' },
  '/explore/marks': { title: '标志方案', description: 'ZNZSKYLARK 的掠翼、折翼与晶羽标志设计对照。' },
}

function routeMetadata(pathname: string, search: string): Metadata {
  const categoryId = pathname === '/notes' ? new URLSearchParams(search).get('category') : pathname.split('/')[2]
  if (categoryId === 'reflections') return { title: '我眼中的我', description: '周恩泽的自省手记。', robots: 'noindex, nofollow' }
  const category = noteCategories.find((item) => item.id === categoryId)
  if (pathname === '/notes' && category) return { title: category.label, description: category.description }
  if (pages[pathname]) return pages[pathname]
  if (pathname.startsWith('/notes/') && category) {
    const parts = pathname.split('/')
    if (parts.length === 3) return { title: category.label, description: category.description }
    if (parts.length === 4) return { title: `${category.label} · 记录`, description: category.description }
    if (parts.length === 5 && parts[4] === 'edit') return { title: '编辑记录', robots: 'noindex, follow' }
  }
  return { title: '页面未找到', description: '这个页面可能已经移动，或者地址输入有误。', robots: 'noindex, follow' }
}

function updateMeta(attribute: 'name' | 'property', key: string, content: string) {
  let element = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`)
  if (!element) {
    element = document.createElement('meta')
    element.setAttribute(attribute, key)
    document.head.append(element)
  }
  element.content = content
}

export function RouteMetadataProvider({ children }: PropsWithChildren) {
  const { pathname, search } = useLocation()
  const [pageOverride, setPageOverride] = useState<PageOverride>()
  const metadata = pageOverride?.pathname === pathname ? pageOverride : routeMetadata(pathname.replace(/\/+$/, '') || '/', search)
  const title = metadata.title === siteConfig.seo.title || metadata.title.endsWith(' | ZNZSKYLARK') ? metadata.title : `${metadata.title} | ZNZSKYLARK`
  const description = metadata.description || siteConfig.seo.description
  const robots = metadata.robots || 'index, follow'

  useEffect(() => {
    document.title = title
    updateMeta('name', 'description', description)
    updateMeta('property', 'og:title', title)
    updateMeta('property', 'og:description', description)
    updateMeta('name', 'twitter:title', title)
    updateMeta('name', 'twitter:description', description)
    updateMeta('name', 'robots', robots)
  }, [title, description, robots])

  return <MetadataContext.Provider value={setPageOverride}>{children}</MetadataContext.Provider>
}

export function PageMetadata({ title, description, robots }: Metadata) {
  const setPageOverride = useContext(MetadataContext)
  const { pathname } = useLocation()
  useEffect(() => {
    if (!setPageOverride) return
    const value = { pathname, title, description, robots }
    setPageOverride(value)
    return () => setPageOverride((current) => current === value ? undefined : current)
  }, [setPageOverride, pathname, title, description, robots])
  return null
}
