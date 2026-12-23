import { useSyncExternalStore } from 'react'
import { fetchCloudNotes, type CloudLibraryScope, type CloudNote } from './cloudNotes'
import { supabase } from './supabase'

export type CloudLibraryStatus = 'connecting' | 'online' | 'offline' | 'error' | 'unconfigured'

type CloudLibrarySnapshot = {
  status: CloudLibraryStatus
  notes: CloudNote[]
  checkedAt: number | null
}

function createLibraryStore(scope: CloudLibraryScope) {
  let snapshot: CloudLibrarySnapshot = {
    status: supabase ? 'connecting' : 'unconfigured',
    notes: [],
    checkedAt: null,
  }
  let pendingRequest: Promise<boolean> | null = null
  let listening = false
  const listeners = new Set<() => void>()

  function publish(next: CloudLibrarySnapshot) {
    snapshot = next
    listeners.forEach((listener) => listener())
  }

  function refresh() {
    if (!supabase) {
      publish({ ...snapshot, status: 'unconfigured', checkedAt: Date.now() })
      return Promise.resolve(false)
    }
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      publish({ ...snapshot, status: 'offline', checkedAt: Date.now() })
      return Promise.resolve(false)
    }
    if (pendingRequest) return pendingRequest

    publish({ ...snapshot, status: 'connecting' })
    pendingRequest = fetchCloudNotes(scope)
      .then((notes) => {
        publish({ status: navigator.onLine ? 'online' : 'offline', notes, checkedAt: Date.now() })
        return true
      })
      .catch(() => {
        publish({
          ...snapshot,
          status: typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'error',
          checkedAt: Date.now(),
        })
        return false
      })
      .finally(() => { pendingRequest = null })

    return pendingRequest
  }

  function refreshAfterMutation() {
    // An earlier list read may finish with the version from before this write.
    if (pendingRequest) void pendingRequest.then(refresh)
    else void refresh()
  }

  function startListening() {
    if (listening || typeof window === 'undefined') return
    listening = true

    window.addEventListener('online', refresh)
    window.addEventListener('offline', refresh)
    window.addEventListener('notes-cloud-sync', refreshAfterMutation)
    void refresh()
  }

  function stopListening() {
    if (!listening || typeof window === 'undefined') return
    listening = false
    window.removeEventListener('online', refresh)
    window.removeEventListener('offline', refresh)
    window.removeEventListener('notes-cloud-sync', refreshAfterMutation)
  }

  function subscribe(listener: () => void) {
    listeners.add(listener)
    startListening()
    return () => {
      listeners.delete(listener)
      if (listeners.size === 0) stopListening()
    }
  }

  function getSnapshot() {
    return snapshot
  }

  return { subscribe, getSnapshot, refresh, hasSubscribers: () => listeners.size > 0 }
}

const libraries = { journal: createLibraryStore('journal'), all: createLibraryStore('all') }

export function refreshCloudLibrary() {
  const active = Object.values(libraries).filter(library => library.hasSubscribers())
  if (!active.length) return libraries.journal.refresh()
  return Promise.all(active.map(library => library.refresh())).then(results => results.every(Boolean))
}

export function useCloudLibrarySnapshot(scope: CloudLibraryScope = 'journal') {
  const { subscribe, getSnapshot } = libraries[scope]
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
}
