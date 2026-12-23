import { allNoteCategories, type NoteCategoryId } from '../content/site'

type NoteMeta = {
  title: string
  date: string
  summary?: string
  cover?: string
}

export type Note = NoteMeta & {
  source: 'seed'
  slug: string
  category: NoteCategoryId
  categoryLabel: string
  body: string
}

const modules = import.meta.glob<string>('../content/notes/**/*.md', {
  eager: true,
  import: 'default',
  query: '?raw',
})

function parseFrontmatter(raw: string): { meta: NoteMeta; body: string } {
  const match = raw.match(/^---\s*([\s\S]*?)\s*---\s*([\s\S]*)$/)

  if (!match) {
    return {
      meta: {
        title: '未命名记录',
        date: new Date().toISOString().slice(0, 10),
      },
      body: raw,
    }
  }

  const meta = match[1].split('\n').reduce<Record<string, string>>((acc, line) => {
    const [key, ...rest] = line.split(':')
    if (!key || rest.length === 0) return acc
    acc[key.trim()] = rest.join(':').trim().replace(/^["']|["']$/g, '')
    return acc
  }, {})

  return {
    meta: {
      title: meta.title || '未命名记录',
      date: meta.date || new Date().toISOString().slice(0, 10),
      summary: meta.summary || undefined,
      cover: meta.cover || undefined,
    },
    body: match[2].trim(),
  }
}

function readNotes(): Note[] {
  return Object.entries(modules)
    .map(([path, raw]) => {
      const parts = path.split('/')
      const filename = parts.at(-1) ?? 'note.md'
      const category = parts.at(-2) as NoteCategoryId
      const categoryInfo = getCategory(category)
      const { meta, body } = parseFrontmatter(raw)

      return {
        ...meta,
        source: 'seed' as const,
        slug: filename.replace(/\.md$/, ''),
        category,
        categoryLabel: categoryInfo?.label ?? category,
        body,
      }
    })
    .sort((a, b) => b.date.localeCompare(a.date))
}

const allSeedNotes = readNotes()
const exampleNoteKeys = new Set(['life/welcome', 'study/welcome', 'games/welcome', 'anime/welcome'])

// Keep legacy examples available by URL, but out of the reading library.
export const notes = allSeedNotes.filter((note) => !exampleNoteKeys.has(`${note.category}/${note.slug}`))

export function getCategory(id: string) {
  return allNoteCategories.find((category) => category.id === id)
}

export function getNotesByCategory(category: string) {
  return notes.filter((note) => note.category === category)
}

export function getNote(category: string, slug: string) {
  return allSeedNotes.find((note) => note.category === category && note.slug === slug)
}

export function searchNotes(query: string, list = notes) {
  const normalized = query.trim().toLowerCase()
  if (!normalized) return list

  return list.filter((note) => note.title.toLowerCase().includes(normalized))
}
