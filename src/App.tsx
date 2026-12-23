import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { AudioProvider } from './components/audio/AudioProvider'
import { SiteFrame } from './components/layout/SiteFrame'
import { ChromaticFrame, MarksPage } from './components/chromatic/ChromaticFrame'
import { WorldsFrame, WorldIdeasPage } from './components/worlds/WorldsFrame'
import { SynthesisFrame } from './components/synthesis/SynthesisFrame'
import { RouteBehavior, type RoutePosition } from './components/layout/RouteBehavior'
import { RouteMetadataProvider } from './components/layout/RouteMetadata'
import { PetVisibilityContext, type PetVisibility } from './components/pet/petVisibility'
import { startPrivateDraftSync } from './lib/privateDraftSync'
import { useDraftFolderBackupAfterSync } from './lib/draftFolderBackup'

const HomePage = lazy(() => import('./components/home/HomePage').then((module) => ({ default: module.HomePage })))
const ComfyStudioPage = lazy(() => import('./components/projects/ComfyStudioPage').then((module) => ({ default: module.ComfyStudioPage })))
const NotesHome = lazy(() => import('./components/notes/NotesHome').then((module) => ({ default: module.NotesHome })))
const NotesCategoryPage = lazy(() => import('./components/notes/NotesCategoryPage').then((module) => ({ default: module.NotesCategoryPage })))
const NotesCategoryLayout = lazy(() => import('./components/notes/Reflections').then((module) => ({ default: module.NotesCategoryLayout })))
const NoteDetailPage = lazy(() => import('./components/notes/NoteDetailPage').then((module) => ({ default: module.NoteDetailPage })))
const NoteEditorPage = lazy(() => import('./components/notes/NoteEditorPage').then((module) => ({ default: module.NoteEditorPage })))
const AuthorLoginPage = lazy(() => import('./components/notes/AuthorLoginPage').then((module) => ({ default: module.AuthorLoginPage })))
const NotFoundPage = lazy(() => import('./components/notes/NotFoundPage').then((module) => ({ default: module.NotFoundPage })))
const FluxPage = lazy(() => import('./components/chromatic/FluxPage').then((module) => ({ default: module.FluxPage })))
const PulsePage = lazy(() => import('./components/chromatic/PulsePage').then((module) => ({ default: module.PulsePage })))
const PrismPage = lazy(() => import('./components/chromatic/PrismPage').then((module) => ({ default: module.PrismPage })))
const FusionPage = lazy(() => import('./components/worlds/FusionPage').then((module) => ({ default: module.FusionPage })))
const RadioPage = lazy(() => import('./components/worlds/RadioPage').then((module) => ({ default: module.RadioPage })))
const AtlasPage = lazy(() => import('./components/worlds/AtlasPage').then((module) => ({ default: module.AtlasPage })))
const SynthesisPage = lazy(() => import('./components/synthesis/SynthesisPage'))

export default function App() {
  useEffect(startPrivateDraftSync, [])
  useDraftFolderBackupAfterSync()
  const { pathname, search, hash } = useLocation()
  const position = useRef<RoutePosition>({ pathname, hash, settled: false })
  const petVisibility = useState<PetVisibility>('hidden')
  const Frame = pathname === '/' ? SynthesisFrame
    : /^\/worlds\/original\/?$/.test(pathname) ? SiteFrame
    : pathname.startsWith('/worlds') ? WorldsFrame : pathname.startsWith('/explore') ? ChromaticFrame : SiteFrame
  return (
    <AudioProvider>
      <RouteMetadataProvider>
        <PetVisibilityContext.Provider value={petVisibility}>
          <Frame>
            <Suspense fallback={<div className="route-loader" aria-label="正在打开页面"><span /></div>}>
              <Routes>
                <Route path="/worlds" element={<Navigate to="/worlds/fusion" replace />} />
                <Route path="/worlds/fusion" element={<FusionPage />} />
                <Route path="/worlds/synthesis" element={<Navigate to={{ pathname: '/', search, hash }} replace />} />
                <Route path="/worlds/original" element={<HomePage />} />
                <Route path="/worlds/radio" element={<RadioPage />} />
                <Route path="/worlds/atlas" element={<AtlasPage />} />
                <Route path="/worlds/ideas" element={<WorldIdeasPage />} />
                <Route path="/explore" element={<Navigate to="/explore/flux" replace />} />
                <Route path="/explore/flux" element={<FluxPage />} />
                <Route path="/explore/pulse" element={<PulsePage />} />
                <Route path="/explore/prism" element={<PrismPage />} />
                <Route path="/explore/marks" element={<MarksPage />} />
                <Route path="/" element={<SynthesisPage />} />
                <Route path="/projects" element={<Navigate to={{ pathname: '/', search, hash: '#world-work' }} replace />} />
                <Route path="/projects/comfyui-agent-studio" element={<ComfyStudioPage />} />
                <Route path="/notes" element={<NotesHome />} />
                <Route path="/notes/new" element={<NoteEditorPage />} />
                <Route path="/notes/author" element={<AuthorLoginPage />} />
                <Route path="/notes/:category" element={<NotesCategoryLayout />}>
                  <Route index element={<NotesCategoryPage />} />
                  <Route path=":slug/edit" element={<NoteEditorPage />} />
                  <Route path=":slug" element={<NoteDetailPage />} />
                </Route>
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
              <RouteBehavior position={position} />
            </Suspense>
          </Frame>
        </PetVisibilityContext.Provider>
      </RouteMetadataProvider>
    </AudioProvider>
  )
}
