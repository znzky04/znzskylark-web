import { useCallback, useEffect, useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { notesDb } from './localNotes'
import { fetchPublicPost, type PublicPost } from './publicPosts'
import { allNoteCategories } from '../content/site'
import { usePrivateDraftSync } from './privateDraftSync'

// A draft slug stays local. Never send it to the public reading API just to
// discover that it is a draft, even when the local database is slow to open.
export function useLibraryNoteState(category: string, slug: string, _includeDrafts: true) {
  const { status } = usePrivateDraftSync()
  const [attempt, setAttempt] = useState(0)
  const retry = useCallback(() => setAttempt(n => n + 1), [])
  const key = JSON.stringify([category, slug, attempt])
  const valid = slug && allNoteCategories.some(item => item.id === category)
  const local = useLiveQuery(async () => {
    if (!valid) return { key }
    try {
      return { key, note: await notesDb.notes.where('slug').equals(slug).first() }
    } catch { return { key, error: true } }
  }, [key])
  const resolved = local?.key === key ? local : undefined
  const [remote, setRemote] = useState<{ key: string; note?: PublicPost; error?: boolean }>()
  const waiting = status === 'checking' || status === 'syncing'
  const draftLink = location.hash.split('?')[0] === '#/notes/new'
  const fetchPost = !!valid && !waiting && !draftLink && !!resolved && !resolved.note && !resolved.error
  useEffect(() => {
    if (!fetchPost) return
    let active = true
    void fetchPublicPost(category, slug).then(
      note => { if (active) setRemote({ key, note }) },
      () => { if (active) setRemote({ key, error: true }) },
    )
    return () => { active = false }
  }, [key, fetchPost, category, slug])
  const publicEntry = fetchPost && remote?.key === key ? remote : undefined
  const note = useMemo(() => {
    if (resolved?.note) return resolved.note.category === category ? { ...resolved.note, source: 'local' as const } : undefined
    if (publicEntry?.note) return { ...publicEntry.note, source: 'public' as const }
  }, [category, resolved, publicEntry])
  return {
    note, retry,
    loading: !!valid && !note && (!resolved || (fetchPost && !publicEntry) || waiting),
    error: !note && Boolean(resolved?.error || publicEntry?.error),
  }
}
