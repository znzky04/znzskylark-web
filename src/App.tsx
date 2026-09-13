import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import { AudioProvider } from './components/audio/AudioProvider'
import { SiteFrame } from './components/layout/SiteFrame'

const HomePage = lazy(() => import('./components/home/HomePage').then((module) => ({ default: module.HomePage })))
const NotesHome = lazy(() => import('./components/notes/NotesHome').then((module) => ({ default: module.NotesHome })))
const NotesCategoryPage = lazy(() => import('./components/notes/NotesCategoryPage').then((module) => ({ default: module.NotesCategoryPage })))
const NoteDetailPage = lazy(() => import('./components/notes/NoteDetailPage').then((module) => ({ default: module.NoteDetailPage })))
const NoteEditorPage = lazy(() => import('./components/notes/NoteEditorPage').then((module) => ({ default: module.NoteEditorPage })))
const AuthorLoginPage = lazy(() => import('./components/notes/AuthorLoginPage').then((module) => ({ default: module.AuthorLoginPage })))
const NotFoundPage = lazy(() => import('./components/notes/NotFoundPage').then((module) => ({ default: module.NotFoundPage })))

export default function App() {
  return (
    <AudioProvider>
      <SiteFrame>
        <Suspense fallback={<div className="route-loader" aria-label="正在打开页面"><span /></div>}>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/notes" element={<NotesHome />} />
            <Route path="/notes/new" element={<NoteEditorPage />} />
            <Route path="/notes/author" element={<AuthorLoginPage />} />
            <Route path="/notes/:category" element={<NotesCategoryPage />} />
            <Route path="/notes/:category/:slug/edit" element={<NoteEditorPage />} />
            <Route path="/notes/:category/:slug" element={<NoteDetailPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Suspense>
      </SiteFrame>
    </AudioProvider>
  )
}
