import { Route, Routes } from 'react-router-dom'
import { SiteFrame } from './components/layout/SiteFrame'
import { HomePage } from './components/home/HomePage'
import { NotesHome } from './components/notes/NotesHome'
import { NotesCategoryPage } from './components/notes/NotesCategoryPage'
import { NoteDetailPage } from './components/notes/NoteDetailPage'
import { NoteEditorPage } from './components/notes/NoteEditorPage'
import { AuthorLoginPage } from './components/notes/AuthorLoginPage'
import { NotFoundPage } from './components/notes/NotFoundPage'

export default function App() {
  return (
    <SiteFrame>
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
    </SiteFrame>
  )
}
