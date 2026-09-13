import { useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { EditorContent, useEditor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Bold, ChevronLeft, Heading2, ImagePlus, Italic, List, ListOrdered, Redo2, Save, Undo2 } from 'lucide-react'
import { noteCategories, siteConfig, type NoteCategoryId } from '../../content/site'
import { contentForStorage, contentWithLocalImages, makeNoteSlug, notesDb, optimizeImageForStorage, textFromContent } from '../../lib/localNotes'
import { useLibraryNote } from '../../lib/useNotesLibrary'
import { LocalImage } from './LocalImage'
import { NotFoundPage } from './NotFoundPage'
import { contentWithCloudImages, syncLocalNoteToCloud } from '../../lib/cloudNotes'

const emptyDocument = { type: 'doc', content: [{ type: 'paragraph' }] }

type SaveState = 'idle' | 'saving' | 'saved' | 'error'

export function NoteEditorPage() {
  const { category: routeCategory = '', slug = '' } = useParams()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const requestedCategory = (routeCategory || searchParams.get('category') || 'life') as NoteCategoryId
  const categoryIsValid = noteCategories.some((item) => item.id === requestedCategory)
  const existing = useLibraryNote(routeCategory, slug)
  const writableExisting = existing?.source === 'seed' ? undefined : existing
  const generatedId = useRef(makeNoteSlug())
  const [category, setCategory] = useState<NoteCategoryId>(categoryIsValid ? requestedCategory : 'life')
  const [title, setTitle] = useState('')
  const [dirty, setDirty] = useState(false)
  const [saveState, setSaveState] = useState<SaveState>('idle')
  const [cloudState, setCloudState] = useState<'idle' | 'syncing' | 'synced' | 'error'>('idle')
  const [loadError, setLoadError] = useState('')
  const imageUrls = useRef<string[]>([])
  const pendingImageJobs = useRef(new Set<Promise<void>>())
  const [pendingImages, setPendingImages] = useState(0)

  const editor = useEditor({
    extensions: [StarterKit, LocalImage.configure({ allowBase64: false })],
    content: emptyDocument,
    editorProps: {
      attributes: {
        class: 'notes-editor__content content-prose outline-none',
      },
    },
    onUpdate: () => setDirty(true),
  })

  useEffect(() => {
    if (!writableExisting || !editor) return
    let active = true

    const contentPromise = writableExisting.source === 'local'
      ? contentWithLocalImages(writableExisting.content)
      : contentWithCloudImages(writableExisting.content, writableExisting.id).then((content) => ({ content, urls: [] as string[] }))

    void contentPromise.then(({ content, urls }) => {
      if (!active) {
        urls.forEach(URL.revokeObjectURL)
        return
      }
      imageUrls.current.forEach(URL.revokeObjectURL)
      imageUrls.current = urls
      setCategory(writableExisting.category)
      setTitle(writableExisting.title)
      editor.commands.setContent(content, { emitUpdate: false })
      setDirty(false)
    }).catch(() => setLoadError('这篇记录里的图片无法加载，但文字内容仍可编辑。'))

    return () => {
      active = false
    }
  }, [editor, writableExisting?.id])

  useEffect(() => () => imageUrls.current.forEach(URL.revokeObjectURL), [])

  async function saveNote(goToDetail = false) {
    if (!editor) return
    if (pendingImageJobs.current.size > 0) {
      setSaveState('saving')
      await Promise.all([...pendingImageJobs.current])
    }
    const content = editor.getJSON()
    const plainText = textFromContent(content)
    const cleanTitle = title.trim()

    if (!cleanTitle && !plainText) return

    const now = new Date().toISOString()
    const id = writableExisting?.id ?? generatedId.current
    const noteSlug = writableExisting?.slug ?? id
    setSaveState('saving')

    try {
      const localNote = {
        id,
        slug: noteSlug,
        category,
        title: cleanTitle || '未命名记录',
        content: contentForStorage(content),
        plainText,
        createdAt: writableExisting?.createdAt ?? now,
        updatedAt: now,
        isDraft: false,
      }
      await notesDb.notes.put(localNote)
      setCloudState('syncing')
      try {
        const cloudResult = await syncLocalNoteToCloud(localNote)
        setCloudState(cloudResult === 'synced' ? 'synced' : 'idle')
      } catch {
        setCloudState('error')
      }
      setDirty(false)
      setSaveState('saved')
      if (goToDetail) navigate(`/notes/${category}/${noteSlug}`)
    } catch {
      setSaveState('error')
    }
  }

  useEffect(() => {
    if (!dirty) return
    const timer = window.setTimeout(() => void saveNote(false), 1500)
    return () => window.clearTimeout(timer)
  }, [dirty, title, category, editor])

  async function insertImage(file?: File) {
    if (!file || !editor) return
    if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type)) {
      setLoadError('请插入 JPEG、PNG、WebP 或 GIF 图片。')
      return
    }
    if (file.size > 10 * 1024 * 1024) {
      setLoadError('图片超过 10 MB，请先压缩后再插入。')
      return
    }

    const noteId = writableExisting?.id ?? generatedId.current
    const assetId = crypto.randomUUID()

    const job = (async () => {
      const optimized = await optimizeImageForStorage(file)
      const url = URL.createObjectURL(optimized)
      try {
        await notesDb.assets.add({ id: assetId, noteId, blob: optimized, mimeType: optimized.type, createdAt: new Date().toISOString() })
        imageUrls.current.push(url)
        editor.commands.insertContent({ type: 'image', attrs: { src: url, assetId } })
        setLoadError('')
      } catch {
        URL.revokeObjectURL(url)
        setLoadError('图片没有保存成功，请检查浏览器存储空间。')
      }
    })()

    pendingImageJobs.current.add(job)
    setPendingImages(pendingImageJobs.current.size)
    try {
      await job
    } finally {
      pendingImageJobs.current.delete(job)
      setPendingImages(pendingImageJobs.current.size)
    }
  }

  if (!categoryIsValid || (slug && existing?.source === 'seed')) return <NotFoundPage />

  const statusText = {
    idle: pendingImages ? '正在处理图片' : '自动保存已开启',
    saving: pendingImages ? '正在处理图片' : '正在保存',
    saved: '已保存到这台设备',
    error: '保存失败，请重试',
  }[saveState]

  const cloudStatus = {
    idle: '',
    syncing: '云端同步中',
    synced: '已同步到云端',
    error: '云端同步失败，本地已保存',
  }[cloudState]

  return (
    <main
      className="notes-writing-shell relative z-10 min-h-screen px-4 pb-20 pt-28 sm:px-5"
      style={{ '--site-bg': `url(${siteConfig.notesBackground})` } as CSSProperties}
    >
      <section className="notes-writing-sheet mx-auto max-w-4xl overflow-hidden rounded-[32px] shadow-[0_28px_90px_rgba(0,0,0,0.2)]">
        <header className="notes-writing-toolbar flex flex-wrap items-center gap-3 border-b border-[#1d2330]/10 px-5 py-4 sm:px-8">
          <Link to={writableExisting ? `/notes/${writableExisting.category}/${writableExisting.slug}` : `/notes/${category}`} className="notes-tool-button" aria-label="返回">
            <ChevronLeft size={18} />
          </Link>
          <select value={category} onChange={(event) => { setCategory(event.target.value as NoteCategoryId); setDirty(true) }} className="notes-category-select">
            {noteCategories.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
          </select>
          <span className={`ml-auto text-xs ${saveState === 'error' || cloudState === 'error' ? 'text-[#b94b3d]' : 'text-[#6d7179]'}`}>{cloudStatus || statusText}</span>
          <button type="button" onClick={() => void saveNote(true)} className="notes-save-button"><Save size={15} />保存</button>
        </header>

        <div className="px-5 py-9 sm:px-12 sm:py-12">
          <input
            value={title}
            onChange={(event) => { setTitle(event.target.value); setDirty(true) }}
            className="notes-title-input"
            placeholder="写下一个标题"
            aria-label="文章标题"
          />
          <p className="mt-3 text-sm text-[#737987]">创建时间会自动记录；保存时保留本地副本，作者登录后同步到云端。</p>

          <div className="notes-editor-tools mt-8" aria-label="编辑工具">
            <button type="button" onClick={() => editor?.chain().focus().toggleBold().run()} className={editor?.isActive('bold') ? 'is-active' : ''} aria-label="加粗"><Bold size={17} /></button>
            <button type="button" onClick={() => editor?.chain().focus().toggleItalic().run()} className={editor?.isActive('italic') ? 'is-active' : ''} aria-label="斜体"><Italic size={17} /></button>
            <button type="button" onClick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()} className={editor?.isActive('heading', { level: 2 }) ? 'is-active' : ''} aria-label="小标题"><Heading2 size={18} /></button>
            <button type="button" onClick={() => editor?.chain().focus().toggleBulletList().run()} className={editor?.isActive('bulletList') ? 'is-active' : ''} aria-label="无序列表"><List size={18} /></button>
            <button type="button" onClick={() => editor?.chain().focus().toggleOrderedList().run()} className={editor?.isActive('orderedList') ? 'is-active' : ''} aria-label="有序列表"><ListOrdered size={18} /></button>
            <label className="notes-image-button" aria-label="插入图片"><ImagePlus size={18} /><input type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={(event) => void insertImage(event.target.files?.[0])} /></label>
            <span className="notes-tools-spacer" />
            <button type="button" onClick={() => editor?.chain().focus().undo().run()} aria-label="撤销"><Undo2 size={18} /></button>
            <button type="button" onClick={() => editor?.chain().focus().redo().run()} aria-label="重做"><Redo2 size={18} /></button>
          </div>

          {loadError ? <p className="mt-4 text-sm text-[#b94b3d]">{loadError}</p> : null}
          <EditorContent editor={editor} className="notes-editor mt-6" />
        </div>
      </section>
    </main>
  )
}
