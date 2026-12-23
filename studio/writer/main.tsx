import { useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { createHashRouter, RouterProvider, Link, Outlet, useLocation, useParams } from 'react-router-dom'
import { startPrivateDraftSync, syncPrivateDrafts, getPrivateDraftSyncState } from './lib/privateDraftSync'
import { useDraftFolderBackupAfterSync } from './lib/draftFolderBackup'
import { t, en, reading } from './i18n'
import { allNoteCategories } from './content/site'
import { Desk } from './Desk'
import { Editor } from './Editor'
export { removePublishedEntry } from './Desk'
export { setEntryPin } from './lib/publicPosts'

// Give a paired device a chance to acknowledge the last edit before the
// document unloads. Local changes remain queued if the network is slow.
function useReaderExit(destination: string) {
  useEffect(() => {
    let active = true
    const go = () => { if (active) window.location.replace(destination) }
    const timer = setTimeout(go, 2400)
    if (getPrivateDraftSyncState().paired && navigator.onLine) void syncPrivateDrafts().then(go, go)
    else go()
    return () => { active = false; clearTimeout(timer) }
  }, [destination])
}

function Reader() {
  const { category, slug } = useParams()
  const valid = allNoteCategories.some(item => item.id === category) && slug && /^[a-f0-9-]{36}$/i.test(slug)
  useReaderExit(reading(valid ? '/notes/' + category + '/' + slug : '/notes'))
  return <a href={reading()}>{t('回到记录空间', 'Back to journal')}</a>
}

function Frame() {
  const { pathname, search } = useLocation()
  const desk = pathname === '/notes/author'
  useEffect(startPrivateDraftSync, [])
  useDraftFolderBackupAfterSync()
  useEffect(() => {
    document.title = (desk ? t('写作台', 'My desk') : t('写作', 'Write')) + ' · ZNZSKYLARK'
    window.scrollTo(0, 0)
  }, [pathname, desk])
  // Inside the hash router, leaving an editor first goes through useBlocker.
  return <>
    <nav className="desk-nav" aria-label={t('写作导航', 'Writing navigation')}>
      <Link to="/home" className="desk-brand"><i aria-hidden="true" />{t('首页', 'Home')}</Link>
      <Link to="/notes">{t('记录空间', 'Journal')}</Link>
      <Link to="/notes/author" aria-current={desk ? 'page' : undefined}>{t('写作台', 'My desk')}</Link>
      <a href={'./desk.html' + (en ? '' : '?lang=en') + '#' + pathname + search} hrefLang={t('en', 'zh-CN')}>{t('EN', '中文')}</a>
    </nav>
    <Outlet />
  </>
}

function Home() {
  useReaderExit(reading('/home'))
  return null
}

// The reader can import owner actions without mounting a second router.
const createDeskRouter = () => createHashRouter([{
  path: '/', element: <Frame />, errorElement: <p className="desk-failure">{t('暂时无法打开写作台。', 'The desk couldn’t open.')} <a href={reading()}>{t('返回记录空间', 'Back to journal')}</a></p>,
  children: [
    { path: 'home', element: <Home /> },
    { path: 'notes/new', element: <Editor /> },
    { path: 'notes/:category/:slug/edit', element: <Editor /> },
    { path: 'notes/:category/:slug', element: <Reader /> },
    { path: 'notes', element: <Reader /> },
    { path: 'notes/author', element: <Desk /> },
    { path: '*', element: <Desk /> },
  ],
}])
const root = document.getElementById('desk-root')
if (root) createRoot(root).render(<RouterProvider router={createDeskRouter()} />)
