import { useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { EditorContent, useEditor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, CalendarDays, Pencil, Trash2 } from 'lucide-react'
import { siteConfig } from '../../content/site'
import { contentWithLocalImages, deleteLocalNote } from '../../lib/localNotes'
import { useLibraryNote } from '../../lib/useNotesLibrary'
import { contentWithCloudImages, deleteCloudNote, getAuthorSession } from '../../lib/cloudNotes'
import { LocalImage } from './LocalImage'
import { NotFoundPage } from './NotFoundPage'

export function NoteDetailPage() {
  const { category = '', slug = '' } = useParams()
  const navigate = useNavigate()
  const note = useLibraryNote(category, slug)
  const localNote = note?.source === 'local' ? note : undefined
  const storedNoteId = note && note.source !== 'seed' ? note.id : undefined
  const [readyContent, setReadyContent] = useState<unknown>()
  const [isAuthor, setIsAuthor] = useState(false)
  const [deleteError, setDeleteError] = useState('')
  const urls = useRef<string[]>([])
  const editor = useEditor({ extensions: [StarterKit, LocalImage], editable: false, content: { type: 'doc', content: [{ type: 'paragraph' }] }, editorProps: { attributes: { class: 'content-prose outline-none' } } })

  useEffect(() => {
    void getAuthorSession().then((session) => setIsAuthor(Boolean(session)))
  }, [])

  useEffect(() => {
    if (!note || note.source === 'seed' || !editor) return
    let active = true
    const contentPromise = note.source === 'local'
      ? contentWithLocalImages(note.content)
      : contentWithCloudImages(note.content, note.id).then((content) => ({ content, urls: [] as string[] }))

    void contentPromise.then(({ content, urls: nextUrls }) => {
      if (!active) { nextUrls.forEach(URL.revokeObjectURL); return }
      urls.current.forEach(URL.revokeObjectURL)
      urls.current = nextUrls
      setReadyContent(content)
      editor.commands.setContent(content, { emitUpdate: false })
    })
    return () => { active = false }
  }, [editor, storedNoteId, note?.source])

  useEffect(() => () => urls.current.forEach(URL.revokeObjectURL), [])

  async function removeNote() {
    if (!note || note.source === 'seed' || !window.confirm(`确定删除“${note.title}”吗？此操作无法撤销。`)) return
    setDeleteError('')

    try {
      const result = await deleteCloudNote(note.id)
      if (result === 'signed-out') {
        setDeleteError('请先登录作者账户，再删除云端文章。')
        return
      }
      if (localNote) await deleteLocalNote(localNote)
      navigate(`/notes/${note.category}`)
    } catch {
      setDeleteError('删除失败，请重试。')
    }
  }

  if (!note) return <NotFoundPage />

  return (
    <main className="notes-library relative z-10 min-h-screen px-4 pb-20 pt-28 sm:px-5" style={{ '--site-bg': `url(${siteConfig.notesBackground})` } as CSSProperties}>
      <article className="mx-auto max-w-4xl">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4"><Link className="inline-flex items-center gap-2 text-sm text-[var(--muted)] transition hover:text-[var(--ink)]" to={`/notes/${note.category}`}><ArrowLeft size={16} />返回{note.categoryLabel}</Link>{(localNote || (note.source === 'cloud' && isAuthor)) ? <div className="flex items-center gap-2"><Link to={`/notes/${note.category}/${note.slug}/edit`} className="notes-detail-action"><Pencil size={15} />编辑</Link><button type="button" onClick={() => void removeNote()} className="notes-detail-action notes-detail-action--danger"><Trash2 size={15} />删除</button></div> : null}</div>
        <div className="notes-paper overflow-hidden rounded-[30px] shadow-[0_24px_80px_rgba(0,0,0,0.2)]">
          {'cover' in note && note.cover ? <img className="aspect-[16/7] w-full object-cover" src={note.cover} alt="" /> : null}
          <header className="border-b border-[#1d2330]/10 p-7 sm:p-11"><p className="notes-eyebrow">{note.categoryLabel}</p><h1 className="balanced mt-5 text-5xl font-black leading-[0.92] tracking-[-0.055em] sm:text-7xl">{note.title}</h1><p className="mt-6 inline-flex items-center gap-2 text-sm text-[#596473]"><CalendarDays size={16} /> {note.date}{localNote ? ` · 更新于 ${localNote.updatedAt.slice(0, 10)}` : ''}</p>{note.summary ? <p className="pretty mt-7 max-w-2xl text-lg leading-9 text-[#4e5968]">{note.summary}</p> : null}</header>
          <div className="p-7 sm:p-11">{note.source === 'seed' ? <div className="content-prose"><ReactMarkdown remarkPlugins={[remarkGfm]}>{note.body}</ReactMarkdown></div> : readyContent ? <EditorContent editor={editor} /> : <p className="text-[#596473]">正在打开这篇记录…</p>}{deleteError ? <p className="mt-5 text-sm text-[#b94b3d]">{deleteError}</p> : null}</div>
        </div>
      </article>
    </main>
  )
}
