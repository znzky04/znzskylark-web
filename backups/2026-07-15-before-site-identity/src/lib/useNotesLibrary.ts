import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { noteCategories, type NoteCategoryId } from '../content/site'
import { notes, type Note } from './notes'
import { notesDb, type LocalNote } from './localNotes'
import { fetchCloudNote, fetchCloudNotes, type CloudNote } from './cloudNotes'

export type LibraryNote = Note | (LocalNote & {
  source: 'local'
  date: string
  categoryLabel: string
  summary?: string
})

export type CloudLibraryNote = CloudNote & {
  source: 'cloud'
  date: string
  categoryLabel: string
  summary?: string
}

export type AnyLibraryNote = LibraryNote | CloudLibraryNote

function categoryLabel(category: NoteCategoryId) {
  return noteCategories.find((item) => item.id === category)?.label ?? category
}

function toLibraryNote(note: LocalNote): LibraryNote {
  return {
    ...note,
    source: 'local',
    date: note.updatedAt.slice(0, 10),
    categoryLabel: categoryLabel(note.category),
    summary: note.plainText.slice(0, 92) || undefined,
  }
}

function toCloudLibraryNote(note: CloudNote): CloudLibraryNote {
  return {
    ...note,
    source: 'cloud',
    date: note.updatedAt.slice(0, 10),
    categoryLabel: categoryLabel(note.category),
    summary: note.plainText.slice(0, 92) || undefined,
  }
}

function byNewest(a: AnyLibraryNote, b: AnyLibraryNote) {
  const aTime = a.source === 'seed' ? a.date : a.updatedAt
  const bTime = b.source === 'seed' ? b.date : b.updatedAt
  return bTime.localeCompare(aTime)
}

export function useNotesLibrary() {
  const localNotes = useLiveQuery(() => notesDb.notes.toArray(), [], [])
  const cloudNotes = useCloudNotes()
  const merged = new Map<string, AnyLibraryNote>()
  notes.forEach((note) => merged.set(`${note.category}/${note.slug}`, note))
  cloudNotes.forEach((note) => merged.set(`${note.category}/${note.slug}`, toCloudLibraryNote(note)))
  localNotes.forEach((note) => merged.set(`${note.category}/${note.slug}`, toLibraryNote(note)))
  return [...merged.values()].sort(byNewest)
}

export function useNotesInCategory(category: string) {
  return useNotesLibrary().filter((note) => note.category === category)
}

export function useLibraryNote(category: string, slug: string) {
  const seedNote = notes.find((note) => note.category === category && note.slug === slug)
  const localNote = useLiveQuery(
    () => notesDb.notes.where('[category+slug]').equals([category, slug]).first(),
    [category, slug],
    undefined,
  )

  const [cloudNote, setCloudNote] = useState<CloudNote>()
  useEffect(() => {
    let active = true
    void fetchCloudNote(category, slug).then((note) => { if (active) setCloudNote(note) }).catch(() => { if (active) setCloudNote(undefined) })
    return () => { active = false }
  }, [category, slug])

  return seedNote ?? (localNote ? toLibraryNote(localNote) : cloudNote ? toCloudLibraryNote(cloudNote) : undefined)
}

export function searchLibraryNotes(query: string, list: AnyLibraryNote[]) {
  const normalized = query.trim().toLowerCase()
  if (!normalized) return list

  return list.filter((note) => {
    const searchable = note.source === 'seed' ? `${note.title} ${note.body}` : `${note.title} ${note.plainText}`
    return searchable.toLowerCase().includes(normalized)
  })
}

function useCloudNotes() {
  const [cloudNotes, setCloudNotes] = useState<CloudNote[]>([])

  useEffect(() => {
    let active = true
    const load = () => void fetchCloudNotes().then((notes) => { if (active) setCloudNotes(notes) }).catch(() => { if (active) setCloudNotes([]) })
    load()
    window.addEventListener('notes-cloud-sync', load)
    return () => { active = false; window.removeEventListener('notes-cloud-sync', load) }
  }, [])

  return cloudNotes
}
