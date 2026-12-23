import { BookmarkCheck, X } from 'lucide-react'
import { Link, useLocation, useMatch } from 'react-router-dom'
import { getCategory } from '../../lib/notes'
import { useNotesLibrary } from '../../lib/useNotesLibrary'
import { visibleBookmark } from '../notes/visibleBookmark'
import { bookmarkUrl, focusPassage, type ReadingBookmark } from './readingBookmark'

export default function PetSavedBookmark({ saved, close, clear }: { saved: ReadingBookmark; close: () => void; clear: () => void }) {
  const library = useNotesLibrary()
  const location = useLocation()
  const directory = useMatch('/notes/:category?')
  const mark = visibleBookmark(saved, library)
  if (!mark) return null
  const url = bookmarkUrl(mark)
  const category = directory?.params.category || new URLSearchParams(location.search).get('category')
  const notesReturnTo = directory && (!category || getCategory(category))
    ? location.pathname + location.search : location.state?.notesReturnTo
  return <div className="pet-companion__bookmark">
    <Link to={url} state={{ notesReturnTo }} onClick={event => {
      if (event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
      close()
      if (url === location.pathname + location.hash) {
        event.preventDefault()
        focusPassage(mark.passage)
      }
    }}><BookmarkCheck size={17}/><span><small>继续读 · 第 {mark.passage + 1} 段</small>{mark.title}</span></Link>
    <button type="button" aria-label="移除阅读书签" title="移除阅读书签" onClick={clear}><X size={15}/></button>
  </div>
}
