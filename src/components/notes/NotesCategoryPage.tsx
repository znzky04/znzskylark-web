import { useParams } from 'react-router-dom'
import { NotesHome } from './NotesHome'
import { ReflectionsIndex } from './Reflections'

export function NotesCategoryPage() {
  const { category = '' } = useParams()
  return category === 'reflections' ? <ReflectionsIndex /> : <NotesHome routeCategory={category} />
}
