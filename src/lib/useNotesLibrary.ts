import { useCallback, useEffect, useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { reflectionCategory, type NoteCategoryId } from '../content/site'
import { getCategory, getNote, notes, type Note } from './notes'
import { notesDb, type LocalNote } from './localNotes'
import { fetchCloudNote, type CloudLibraryScope, type CloudNote } from './cloudNotes'
import { useCloudLibrarySnapshot } from './cloudLibraryRuntime'
import { fetchPublicPost, usePublicPosts, type PostSummary, type PublicPost, type PostScope } from './publicPosts'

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

export type PublicLibraryNote = PublicPost & {
  source: 'public'
  date: string
  categoryLabel: string
  summary?: string
}
export type AnyLibraryNote = LibraryNote | CloudLibraryNote | PublicLibraryNote

function categoryLabel(category: NoteCategoryId) {
  return getCategory(category)?.label ?? category
}

function toLibraryNote(note: LocalNote): LibraryNote {
  return {
    ...note,
    source: 'local',
    date: note.updatedAt.slice(0, 10),
    categoryLabel: categoryLabel(note.category),
    summary: undefined,
  }
}

function toCloudLibraryNote(note: CloudNote): CloudLibraryNote {
  return {
    ...note,
    source: 'cloud',
    date: note.updatedAt.slice(0, 10),
    categoryLabel: categoryLabel(note.category),
    summary: undefined,
  }
}

function toPublicLibraryNote(note: PostSummary | PublicPost): PublicLibraryNote {
  return {
    ...note, source: 'public', date: note.updatedAt.slice(0, 10), categoryLabel: categoryLabel(note.category),
    content: 'content' in note ? note.content : { type: 'doc' },
  }
}

function byNewest(a: AnyLibraryNote, b: AnyLibraryNote) {
  const aTime = a.source === 'seed' ? a.date : a.updatedAt
  const bTime = b.source === 'seed' ? b.date : b.updatedAt
  return bTime.localeCompare(aTime)
}

export function notePinTime(note: AnyLibraryNote) {
  return note.source === 'public' ? note.pinnedAt ?? '' : ''
}

function byPinThenNewest(a: AnyLibraryNote, b: AnyLibraryNote) {
  // Keep all six fractional digits of the server's UTC timestamps.
  return notePinTime(b).localeCompare(notePinTime(a)) || byNewest(a, b)
}

function useAllNotes(includeDrafts: boolean, cloudScope: CloudLibraryScope, publicScope: PostScope) {
  const localNotes = useLiveQuery(() => notesDb.notes.toArray(), [], [])
  const cloud = useCloudLibrarySnapshot(cloudScope)
  const publicLibrary = usePublicPosts(publicScope)
  const merged = new Map<string, AnyLibraryNote>()
  notes.forEach((note) => merged.set(`${note.category}/${note.slug}`, note))
  const localIds = new Set(includeDrafts ? localNotes.map(note => note.id) : [])
  cloud.notes.filter(note => !localIds.has(note.id)).forEach((note) => merged.set(`${note.category}/${note.slug}`, toCloudLibraryNote(note)))
  const publicDraftIds = new Set(includeDrafts ? localNotes.map(note => note.publicPost?.id ?? note.id) : [])
  for (const post of publicLibrary.posts) {
    if (!publicDraftIds.has(post.id)) merged.set(`${post.category}/${post.slug}`, toPublicLibraryNote(post))
  }
  for (const note of localNotes) {
    // Legacy saves did not record whether an upload succeeded. The cloud row
    // remains authoritative for those notes; all local copies stay editable.
    if (includeDrafts) {
      merged.set(`${note.category}/${note.slug}`, toLibraryNote(note))
    } else if (note.publication && !note.publicPost && (cloud.status === 'offline' || cloud.status === 'error') && !cloud.notes.some(item => item.id === note.id)) {
      const snapshot = note.publication
      merged.set(`${snapshot.category}/${snapshot.slug}`, toLibraryNote({ ...snapshot, isDraft: false }))
    }
  }
  return [...merged.values()].sort(includeDrafts ? byNewest : byPinThenNewest)
}

export function useNotesLibrary(includeDrafts = false, includeCloudReflections = false) {
  const library = useAllNotes(includeDrafts, includeCloudReflections ? 'all' : 'journal', 'journal')
  return includeDrafts ? library : library.filter((note) => note.category !== reflectionCategory.id)
}

export function useNotesInCategory(category: string) {
  const scope = category === reflectionCategory.id ? 'reflections' : category === 'messages' ? 'messages' : 'journal'
  return useAllNotes(false, scope === 'reflections' ? 'all' : 'journal', scope).filter((note) => note.category === category)
}

export function useLibraryNote(category: string, slug: string) {
  return useLibraryNoteState(category, slug).note
}

export function useLibraryNoteState(category: string, slug: string, includeDrafts = false) {
  const seedNote = getNote(category, slug)
  const key = `${category}/${slug}`
  const [attempt, setAttempt] = useState(0)
  const localResult = useLiveQuery(
    async () => {
      try {
        return { key, note: await notesDb.notes.where('slug').equals(slug).first(), error: false }
      } catch {
        return { key, note: undefined, error: true }
      }
    },
    [category, slug, attempt],
    undefined,
  )

  const [cloudResult, setCloudResult] = useState<{
    key: string; attempt: number; note?: CloudLibraryNote | PublicLibraryNote; error: boolean
    canPin?: boolean; canDelete?: boolean; pinnedAt?: string | null
  }>()
  const retry = useCallback(() => setAttempt((value) => value + 1), [])
  useEffect(() => {
    if (!category || !slug || seedNote) return
    let active = true
    void Promise.allSettled([fetchPublicPost(category, slug), fetchCloudNote(category, slug)]).then(([guestPost, legacyNote]) => {
      if (!active) return
      const detail = guestPost.status === 'fulfilled' ? guestPost.value : undefined
      const legacy = legacyNote.status === 'fulfilled' && legacyNote.value
      setCloudResult({ key, attempt, note: detail ? toPublicLibraryNote(detail.post) : legacy ? toCloudLibraryNote(legacy) : undefined,
        canPin: detail?.canPin, canDelete: detail?.canDelete, pinnedAt: detail?.post.pinnedAt,
        error: guestPost.status === 'rejected' || legacyNote.status === 'rejected' })
    })
    return () => { active = false }
  }, [category, slug, key, attempt, seedNote])

  const cloud = cloudResult?.key === key && cloudResult.attempt === attempt ? cloudResult : undefined
  const local = localResult?.key === key ? localResult : undefined
  const note = useMemo(() => {
    if (seedNote) return seedNote
    if (includeDrafts && !local) return undefined
    if (includeDrafts && local?.note) {
      return local.note.category === category ? toLibraryNote(local.note) : undefined
    }
    if (cloud?.note) return cloud.note
    const snapshot = local?.note?.publication
    if (cloud?.error && !local?.note?.publicPost && snapshot?.category === category) return toLibraryNote({ ...snapshot, isDraft: false })
  }, [seedNote, local, cloud, includeDrafts, category])
  return {
    note,
    canPin: cloud?.canPin === true,
    canDelete: cloud?.canDelete === true,
    pinnedAt: cloud?.pinnedAt,
    loading: Boolean(category && slug && !note && (!local || !cloud)),
    error: !note && Boolean(local?.error || cloud?.error),
    retry,
  }
}

export function searchLibraryNotes(query: string, list: AnyLibraryNote[]) {
  const normalized = query.trim().toLowerCase()
  if (!normalized) return list

  return list.filter((note) => {
    const searchable = note.source === 'seed' ? `${note.title} ${note.body}` : `${note.title} ${note.plainText}`
    return searchable.toLowerCase().includes(normalized)
  })
}
