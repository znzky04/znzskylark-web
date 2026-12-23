import type { JSONContent } from '@tiptap/core'
import { getNote } from '../../lib/notes'
import type { AnyLibraryNote } from '../../lib/useNotesLibrary'
import type { ReadingBookmark } from '../pet/readingBookmark'

function richText(node: JSONContent): string {
  if (node.text) return node.text
  return node.content?.map(richText).join('') ?? ''
}

export function visibleBookmark(mark: ReadingBookmark | null, library: AnyLibraryNote[]): ReadingBookmark | null {
  if (!mark) return null
  let path: string
  try { path = decodeURIComponent(mark.path).replace(/\/$/, '') } catch { return null }
  const parts = path.split('/')
  if (parts.length !== 4) return null
  const [, , category, slug] = parts
  // Historical seed notes remain public at their original URLs outside the catalog.
  const note = library.find(item => path === `/notes/${item.category}/${item.slug}`) ?? getNote(category, slug)
  if (!note) return null

  // Compare current public text, including inline styles on either side of a word.
  let excerpt = mark.excerpt
  if (excerpt) {
    const body = note.source === 'seed'
      ? note.body.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[`*_~]/g, '')
      : richText(note.content)
    if (!body.replace(/\s+/g, ' ').includes(excerpt) && !(note.source === 'seed' && note.body.includes(excerpt))) excerpt = undefined
  }
  return { ...mark, title: note.title, excerpt }
}
