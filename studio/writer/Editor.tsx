import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { EditorContent, useEditor, useEditorState } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Image from '@tiptap/extension-image'
import { Link, useBlocker, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ArrowUpRight, Bold, Heading2, ImagePlus, Italic, List, ListOrdered, Redo2, Save, Undo2 } from 'lucide-react'
import { t } from './i18n'
import { allNoteCategories, type NoteCategoryId } from './content/site'
import { canonicalDraft, contentForStorage, contentWithLocalImages, forkDraft, makeNoteSlug, notesDb, noteVersion, optimizeImageForStorage, textFromContent, type LocalNote, type NoteVersion } from './lib/localNotes'
import { useLibraryNoteState } from './lib/useNotesLibrary'
import { getPrivateDraftSyncState, usePrivateDraftSync } from './lib/privateDraftSync'
import { hasPostEditKey, publishPublicPost } from './lib/publicPosts'
import './editor.css'

// Load v2's stored asset references and embedded public images. Pasted HTML
// cannot provide a local asset ID or trigger a request to an external server.
const LocalImage = Image.extend({
  addAttributes() {
    return { ...this.parent?.(), assetId: { default: null, rendered: false } }
  },
  parseHTML() { return [] },
  renderHTML({ HTMLAttributes }) {
    const { src, alt, title } = HTMLAttributes
    if (!/^(?:blob:|data:image\/(?:png|jpeg|gif|webp);base64,)/i.test(src)) {
      return ['span', { class: 'image-unavailable' }, t('图片暂时不可用', 'Image unavailable')]
    }
    return ['img', { src, alt, title }]
  },
})

function EditorStatus({ message, retry }: { message: string; retry?: () => void }) {
  return <main className="composer-state">
    <p role="status">{message}</p>
    {retry && <button type="button" onClick={retry}>{t('重试', 'Try again')}</button>}
    <Link to="/notes/author">{t('回到写作台', 'Back to my desk')}</Link>
  </main>
}

const emptyDocument = { type: 'doc', content: [{ type: 'paragraph' }] }

type SaveState = 'idle' | 'saving' | 'saved' | 'error'

export function Editor() {
  const { pathname } = useLocation()
  const [query] = useSearchParams()
  const { paired } = usePrivateDraftSync()
  const blocked = !paired && pathname === '/notes/new' && query.get('category') !== 'messages'
  return <NoteEditor key={blocked ? 'owner-only' : pathname} />
}

function NoteEditor() {
  const { category: routeCategory = '', slug: pathSlug = '' } = useParams()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const location = useLocation()
  const requestedCategory = (routeCategory || searchParams.get('category') || 'life') as NoteCategoryId
  // A query-only replacement keeps the editor and its caret in place after
  // the first autosave, while giving this draft a reloadable URL.
  const slug = pathSlug || searchParams.get('draft') || ''
  const categoryIsValid = allNoteCategories.some((item) => item.id === requestedCategory)
  const { note: existing, loading, error, retry } = useLibraryNoteState(requestedCategory, slug, true)
  const privateSync = usePrivateDraftSync()
  const writableExisting = existing?.source === 'local'
    || (existing?.source === 'public' && (privateSync.paired || (existing.category === 'messages' && hasPostEditKey(existing.id))))
    ? existing : undefined
  const [generatedId] = useState(makeNoteSlug)
  const [category, setCategory] = useState<NoteCategoryId>(categoryIsValid ? requestedCategory : 'life')
  const [title, setTitle] = useState('')
  const [revision, setRevision] = useState(0)
  const [savedRevision, setSavedRevision] = useState(0)
  const revisionRef = useRef(0)
  const savedRevisionRef = useRef(0)
  const form = useRef({ title: '', category: categoryIsValid ? requestedCategory : 'life' as NoteCategoryId })
  const metadata = useRef<Pick<LocalNote, 'id' | 'slug' | 'createdAt'>>({ id: generatedId, slug: generatedId, createdAt: new Date().toISOString() })
  const [initialized, setInitialized] = useState(!slug)
  const [composing, setComposing] = useState(false)
  const composingRef = useRef(false)
  const localSave = useRef<Promise<LocalNote | undefined> | null>(null)
  const lastSaved = useRef<LocalNote | undefined>(undefined)
  const fromLocal = useRef(false)
  const publication = useRef<NoteVersion | undefined>(undefined)
  const publicPost = useRef<LocalNote['publicPost']>(undefined)
  const [publishing, setPublishing] = useState(false)
  const publishLock = useRef(false)
  const [publishMessage, setPublishMessage] = useState('')
  const [emptyHint, setEmptyHint] = useState(false)
  const titleInput = useRef<HTMLTextAreaElement>(null)
  const [leaving, setLeaving] = useState(false)
  const departing = useRef(false)
  const mounted = useRef(true)
  const leaveDialog = useRef<HTMLDialogElement>(null)
  const [saveState, setSaveState] = useState<SaveState>('idle')
  const [loadError, setLoadError] = useState('')
  const imageUrls = useRef<string[]>([])
  const imageInput = useRef<HTMLInputElement>(null)
  const pendingImageJobs = useRef(new Set<Promise<void>>())
  const [pendingImages, setPendingImages] = useState(0)
  const dirty = revision > savedRevision

  function markChanged() {
    revisionRef.current += 1
    setRevision(revisionRef.current)
    setSaveState('idle')
    setEmptyHint(false)
  }

  const editor = useEditor({
    extensions: [StarterKit.configure({ link: { openOnClick: false } }), LocalImage],
    content: emptyDocument,
    editable: !slug,
    editorProps: {
      attributes: {
        class: 'notes-editor__content content-prose outline-none',
        role: 'textbox',
        'aria-label': t('文章正文', 'Entry text'),
        'aria-multiline': 'true',
      },
    },
    onUpdate: markChanged,
  })
  const format = useEditorState({ editor, selector: ({ editor }) => ({
    bold: editor?.isActive('bold') ?? false,
    italic: editor?.isActive('italic') ?? false,
    heading: editor?.isActive('heading', { level: 2 }) ?? false,
    bulletList: editor?.isActive('bulletList') ?? false,
    orderedList: editor?.isActive('orderedList') ?? false,
    count: Array.from(editor?.state.doc.textContent.replace(/\s/g, '') || '').length,
  }) })

  useEffect(() => {
    if (!writableExisting || !editor || localSave.current || composingRef.current || pendingImageJobs.current.size) return
    if (initialized && (!lastSaved.current || revisionRef.current !== savedRevisionRef.current ||
      writableExisting.source !== 'local' || writableExisting.id !== metadata.current.id ||
      canonicalDraft(noteVersion(writableExisting)) === canonicalDraft(noteVersion(lastSaved.current)))) return
    let active = true
    function loadContent(content: typeof emptyDocument | LocalNote['content'], urls: string[]) {
      if (!active || (initialized && (revisionRef.current !== savedRevisionRef.current || composingRef.current || pendingImageJobs.current.size))) {
        urls.forEach(URL.revokeObjectURL)
        return
      }
      imageUrls.current.forEach(URL.revokeObjectURL)
      imageUrls.current = urls
      metadata.current = { id: writableExisting!.id, slug: writableExisting!.slug, createdAt: writableExisting!.createdAt }
      publication.current = writableExisting!.source === 'local' ? writableExisting!.publication : noteVersion(writableExisting!)
      publicPost.current = writableExisting!.source === 'public' ? { id: writableExisting!.id, rev: writableExisting!.rev }
        : writableExisting!.source === 'local' ? writableExisting!.publicPost : undefined
      fromLocal.current = writableExisting!.source === 'local'
      lastSaved.current = writableExisting!.source === 'local' ? writableExisting! : { ...noteVersion(writableExisting!), publication: publication.current, publicPost: publicPost.current, isDraft: false }
      form.current = { title: writableExisting!.title, category: writableExisting!.category }
      setCategory(writableExisting!.category)
      setTitle(writableExisting!.title)
      editor!.commands.setContent(content, { emitUpdate: false })
      editor!.setEditable(true, false)
      setInitialized(true)
    }

    const contentPromise = writableExisting.source === 'local'
      ? contentWithLocalImages(writableExisting.content)
      : Promise.resolve({ content: writableExisting.content, urls: [] as string[] })

    void contentPromise.then(({ content, urls }) => {
      loadContent(content, urls)
    }).catch(() => {
      if (!active) return
      loadContent(writableExisting.content, [])
      setLoadError(t('这篇记录里的图片暂时无法加载，已保留原文和图片引用。请稍后重试。', 'Some images could not be loaded. The text and image references are intact.'))
    })

    return () => {
      active = false
    }
  }, [editor, initialized, writableExisting])

  useEffect(() => {
    mounted.current = true
    return () => { mounted.current = false; imageUrls.current.forEach(URL.revokeObjectURL) }
  }, [])

  function persistLatest() {
    if (localSave.current) return localSave.current
    if (!editor || !initialized || composingRef.current) return Promise.resolve(undefined)
    if (lastSaved.current && savedRevisionRef.current === revisionRef.current && !pendingImageJobs.current.size) {
      return Promise.resolve(lastSaved.current)
    }
    const task = (async () => {
      let note: LocalNote | undefined
      do {
        if (composingRef.current) return undefined
        setSaveState('saving')
        while (pendingImageJobs.current.size) await Promise.all([...pendingImageJobs.current])
        if (composingRef.current) return undefined
        const version = revisionRef.current
        const content = editor.getJSON()
        const plainText = textFromContent(content)
        const cleanTitle = form.current.title.trim()
        if (!cleanTitle && editor.isEmpty && !slug && !lastSaved.current) {
          savedRevisionRef.current = version
          setSavedRevision(version)
          setSaveState('idle')
          return undefined
        }
        const saved = { ...metadata.current, category: form.current.category, title: cleanTitle || t('未命名记录', 'Untitled'), content: contentForStorage(content), plainText, updatedAt: new Date().toISOString(), isDraft: true }
        let copiedAssets: Map<string, string> | undefined
        note = await notesDb.transaction('rw', notesDb.notes, notesDb.assets, async () => {
          const current = await notesDb.notes.get(saved.id)
          const changedElsewhere = current ? !lastSaved.current ||
            canonicalDraft(noteVersion(current)) !== canonicalDraft(noteVersion(lastSaved.current)) : fromLocal.current
          if (changedElsewhere) {
            const fork = await forkDraft(saved)
            copiedAssets = fork.replacements
            return fork.copy
          }
          const draft = { ...saved, publicPost: current?.publicPost ?? publicPost.current, publication: current?.publication ?? publication.current }
          await notesDb.notes.put(draft)
          return draft
        })
        if (copiedAssets) {
          metadata.current = { id: note.id, slug: note.slug, createdAt: note.createdAt }
          publication.current = undefined
          publicPost.current = undefined
          const copiedTitle = form.current.title.trim() === cleanTitle ? note.title : form.current.title
          form.current.title = copiedTitle
          setTitle(copiedTitle)
          const replacements = copiedAssets
          const transaction = editor.state.tr
          editor.state.doc.descendants((node, pos) => {
            const assetId = replacements.get(node.attrs.assetId)
            if (assetId) transaction.setNodeMarkup(pos, undefined, { ...node.attrs, assetId })
          })
          if (transaction.docChanged) editor.view.dispatch(transaction)
          setLoadError(t('其他设备已经修改了原稿。这次编辑另存为冲突副本，两份内容都已保留。', 'The draft changed elsewhere. Your edits were saved as a separate copy. Both versions are safe.'))
        }
        fromLocal.current = true
        savedRevisionRef.current = version
        lastSaved.current = note
        setSavedRevision(version)
        setSaveState('saved')
      } while (revisionRef.current > savedRevisionRef.current)
      if (mounted.current && !departing.current && !publishLock.current && note && (slug !== note.slug || requestedCategory !== note.category)) {
        const destination = pathSlug ? `/notes/${note.category}/${note.slug}/edit` : {
          pathname: '/notes/new', search: new URLSearchParams({ draft: note.slug, category: note.category }).toString(),
        }
        navigate(destination, { replace: true, preventScrollReset: true, state: location.state })
      }
      return note
    })().catch(() => { setSaveState('error'); return undefined })
    localSave.current = task
    void task.finally(() => { if (localSave.current === task) localSave.current = null })
    return task
  }

  function promptForContent() {
    setEmptyHint(true)
    titleInput.current?.focus()
  }

  async function saveNote(goToWorkspace = false) {
    if (goToWorkspace) { departing.current = true; setLeaving(true) }
    try {
      const note = await persistLatest()
      if (!note) {
        if (goToWorkspace && !form.current.title.trim() && editor?.isEmpty) promptForContent()
        return false
      }
      if (goToWorkspace && mounted.current) navigate('/notes/author')
      return true
    } finally { if (goToWorkspace) { departing.current = false; setLeaving(false) } }
  }

  async function publish() {
    if (publishLock.current || composingRef.current) return
    publishLock.current = true
    setPublishing(true)
    setPublishMessage('')
    let uploaded = false
    const originalId = metadata.current.id
    try {
      const note = await persistLatest()
      if (!note) {
        if (!form.current.title.trim() && editor?.isEmpty) promptForContent()
        else setPublishMessage(t('草稿保存失败，请检查浏览器存储空间后重试发布。', 'Could not save the draft. Check browser storage before publishing again.'))
        return
      }
      if (!getPrivateDraftSyncState().paired && note.category !== 'messages') {
        setPublishMessage(t('请先配对站主设备。', 'Pair an owner device first.'))
        return
      }
      const publishRevision = savedRevisionRef.current
      if (note.id !== originalId) {
        setPublishMessage(t('冲突副本未公开，请核对后再发表。', 'The conflict copy is still private. Check it before publishing.'))
        return
      }
      const post = await publishPublicPost(note)
      publicPost.current = { id: post.id, rev: post.rev }
      const publicSlug = post.slug
      uploaded = true
      const snapshot = noteVersion(note)
      publication.current = snapshot
      await notesDb.transaction('rw', notesDb.notes, async () => {
        const current = await notesDb.notes.get(note.id)
        if (current) await notesDb.notes.update(note.id, { publicPost: publicPost.current, publication: snapshot, isDraft: current.updatedAt !== note.updatedAt })
      })
      if (mounted.current && !pendingImageJobs.current.size && revisionRef.current === publishRevision) {
        navigate(`/notes/${note.category}/${publicSlug}`, { state: location.state })
      } else if (mounted.current) setPublishMessage(t('已发布所选版本。之后的修改留在本机草稿。', 'Published the selected version. Your later edits are still drafts.'))
    } catch (error) {
      setPublishMessage(uploaded ? t('公开文章已发表，本机状态更新失败。请刷新后检查。', 'Published, but the local record could not be updated. Reload to check.') :
        (error instanceof Error ? error.message + ' ' : '') + t('发表未完成，本机草稿已保留。', 'Publishing failed. Your draft is saved on this device.'))
    } finally {
      publishLock.current = false
      if (mounted.current) setPublishing(false)
    }
  }

  const blocker = useBlocker(() => revisionRef.current > savedRevisionRef.current || pendingImageJobs.current.size > 0)
  // Keep the pending destination and the user's choice to discard intact
  // while the leave dialog is open, even if the tab loses focus.
  const autosave = useEffectEvent(() => {
    if (blocker.state === 'unblocked') void saveNote(false)
  })
  useEffect(() => {
    if (!dirty || composing || !initialized || blocker.state !== 'unblocked') return
    const timer = window.setTimeout(autosave, 1500)
    return () => window.clearTimeout(timer)
  }, [revision, dirty, composing, initialized, blocker.state])

  useEffect(() => {
    if (blocker.state === 'blocked') leaveDialog.current?.showModal()
    else leaveDialog.current?.close()
  }, [blocker.state])

  useEffect(() => {
    if (!dirty && !pendingImages) return
    const warn = (event: BeforeUnloadEvent) => {
      if (revisionRef.current <= savedRevisionRef.current && !pendingImageJobs.current.size) return
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty, pendingImages])

  useEffect(() => {
    const saveOnHide = () => { if (document.visibilityState === 'hidden' && revisionRef.current > savedRevisionRef.current) autosave() }
    document.addEventListener('visibilitychange', saveOnHide)
    return () => document.removeEventListener('visibilitychange', saveOnHide)
  }, [])

  async function saveAndLeave() {
    departing.current = true
    setLeaving(true)
    try {
      const saved = await persistLatest()
      if ((saved || (editor?.isEmpty && !form.current.title.trim() && !lastSaved.current)) && blocker.state === 'blocked' && revisionRef.current === savedRevisionRef.current && !pendingImageJobs.current.size) {
        blocker.proceed()
      }
    } finally { departing.current = false; setLeaving(false) }
  }

  async function insertImage(file?: File) {
    if (!file || !editor || !initialized) return
    if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type)) {
      setLoadError(t('请插入 JPEG、PNG、WebP 或 GIF 图片。', 'Choose a JPEG, PNG, WebP or GIF image.'))
      return
    }
    if (file.size > 10 * 1024 * 1024) {
      setLoadError(t('图片超过 10 MB，请先压缩后再插入。', 'This image is over 10 MB. Compress it before inserting.'))
      return
    }

    const noteId = metadata.current.id
    const assetId = crypto.randomUUID()

    const job = (async () => {
      let url: string | undefined
      try {
        const optimized = await optimizeImageForStorage(file)
        url = URL.createObjectURL(optimized)
        await notesDb.assets.add({ id: assetId, noteId, blob: optimized, mimeType: optimized.type, createdAt: new Date().toISOString() })
        if (!mounted.current) { URL.revokeObjectURL(url); return }
        imageUrls.current.push(url)
        editor.commands.insertContent({ type: 'image', attrs: { src: url, assetId } })
        setLoadError('')
      } catch {
        if (url) URL.revokeObjectURL(url)
        setLoadError(t('图片没有保存成功，请检查浏览器存储空间。', 'Could not save the image. Check browser storage.'))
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

  if (!privateSync.paired && (requestedCategory !== 'messages' || category !== 'messages')) {
    if (privateSync.status === 'checking') return <EditorStatus message={t('正在检查编辑权限…', 'Checking editing access…')} />
    return <main className="composer-state">
      <h1>{t('这个板块仅供站主写作', 'Only the owner can write here')}</h1>
      <Link to="/notes/new?category=messages">{t('给我留言', 'Leave a message')}</Link>
      <Link to="/notes/author">{t('站主配对', 'Pair owner device')}</Link>
    </main>
  }
  if (!categoryIsValid) return <EditorStatus message={t('没有这个分类。', 'Unknown category.')} />
  if (existing?.source === 'public' && !writableExisting) {
    if (privateSync.status === 'checking') return <EditorStatus message={t('正在检查编辑权限…', 'Checking editing access…')} />
    return <main className="composer-state">
      <h1>{t('请用发表时的浏览器或站主已配对的设备编辑', 'Edit in the original browser or on a paired device')}</h1>
      <Link to={`/notes/${existing.category}/${existing.slug}`}>{t('阅读公开文章', 'Read entry')}</Link>
    </main>
  }
  if (slug && !initialized && !existing) {
    if (loading || privateSync.status === 'syncing') return <EditorStatus message={t('正在读取记录…', 'Opening entry…')} />
    if (error) return <EditorStatus message={t('暂时无法打开这篇记录。', 'Unable to load the entry.')} retry={retry} />
    return <EditorStatus message={t('这里找不到这篇记录，请确认这台设备已同步。', 'Entry not found. Make sure this device has synced.')} retry={retry} />
  }

  const statusText = {
    idle: pendingImages ? t('正在处理图片…', 'Processing images…') : dirty ? t('等待自动保存', 'Unsaved changes') : t('已开启自动保存', 'Autosave on'),
    saving: pendingImages ? t('正在处理图片…', 'Processing images…') : t('正在保存…', 'Saving…'),
    saved: dirty ? t('等待自动保存', 'Unsaved changes') : t('已保存到本机', 'Saved on this device'),
    error: t('保存失败，请重试', 'Save failed. Try again'),
  }[saveState]
  const hasPublicVersion = Boolean(publicPost.current || publication.current)
  const wordCount = format?.count ?? 0
  const busy = !initialized || leaving || composing || publishing
  const syncPending = privateSync.paired && (privateSync.status === 'offline' || privateSync.status === 'error')

  return (
    <main className="journal-composer"
      onCompositionStart={() => { composingRef.current = true; setComposing(true) }}
      onCompositionEnd={() => { composingRef.current = false; setComposing(false) }}
      onKeyDown={(event) => {
        if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
          event.preventDefault()
          if (!event.nativeEvent.isComposing && !composingRef.current && !busy) void saveNote(false)
        }
      }}>
      <section className="notes-writing-sheet" aria-label={t('文章编辑器', 'Entry editor')}>
        <aside className="composer-spine">
          <div className="composer-inscription">
            <i aria-hidden="true">Side B</i>
            <h1>{slug ? t('编辑记录', 'Edit entry') : t('新建记录', 'New entry')}</h1>
          </div>
          <div className="composer-disc">
            <span><b>{wordCount.toLocaleString()}</b>{t('字', wordCount === 1 ? 'character' : 'characters')}</span>
          </div>
        </aside>
        <div className="notes-writing-body">
          <header className="notes-writing-toolbar">
            <label className="composer-category">
              <span>{t('分类', 'Category')}</span>
              <select aria-label={t('文章分类', 'Entry category')} disabled={!initialized || !privateSync.paired} value={category}
                onChange={(event) => {
                  const value = event.target.value as NoteCategoryId
                  form.current.category = value
                  setCategory(value)
                  markChanged()
                }}
                className="notes-category-select">
                {allNoteCategories.filter(item => privateSync.paired || item.id === 'messages').map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
              </select>
            </label>
            <span className="notes-save-status" data-state={saveState} role="status">
              {!initialized ? t('正在读取记录', 'Opening…') : composing ? t('输入中', 'Typing…') : statusText}
            </span>
            <button type="button" disabled={busy} onClick={() => void saveNote(true)} className="notes-save-button">
              <Save size={15} />{leaving ? t('正在保存…', 'Saving…') : t('保存草稿', 'Save draft')}
            </button>
          </header>
          {emptyHint && <p id="journal-empty-hint" className="notes-error" role="alert">{t('请先写下标题、正文或插入图片。', 'Add a title, some text or an image first.')}</p>}
          <textarea rows={1}
            ref={titleInput}
            aria-describedby={emptyHint ? 'journal-empty-hint' : undefined}
            id="journal-note-title"
            value={title}
            disabled={!initialized}
            onKeyDown={event => {
              if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
                event.preventDefault()
                editor?.commands.focus('start')
              }
            }}
            onChange={(event) => {
              form.current.title = event.target.value.replace(/[\r\n]+/g, ' ')
              setTitle(form.current.title)
              markChanged()
            }}
            className="notes-title-input"
            placeholder={t('写下一个标题', 'Give it a title')}
            aria-label={t('文章标题', 'Entry title')}
          />
          <fieldset className="notes-editor-tools" disabled={!initialized} aria-label={t('编辑工具', 'Formatting')}>
            <button type="button" onClick={() => editor?.chain().focus().toggleBold().run()} aria-pressed={format?.bold} aria-label={t('加粗', 'Bold')}><Bold size={17} /></button>
            <button type="button" onClick={() => editor?.chain().focus().toggleItalic().run()} aria-pressed={format?.italic} aria-label={t('斜体', 'Italic')}><Italic size={17} /></button>
            <button type="button" onClick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()} aria-pressed={format?.heading} aria-label={t('小标题', 'Heading')}><Heading2 size={18} /></button>
            <button type="button" onClick={() => editor?.chain().focus().toggleBulletList().run()} aria-pressed={format?.bulletList} aria-label={t('无序列表', 'Bullet list')}><List size={18} /></button>
            <button type="button" onClick={() => editor?.chain().focus().toggleOrderedList().run()} aria-pressed={format?.orderedList} aria-label={t('有序列表', 'Numbered list')}><ListOrdered size={18} /></button>
            <button type="button" className="notes-image-button" aria-label={t('插入图片', 'Insert image')} onClick={() => imageInput.current?.click()}><ImagePlus size={18} /></button>
            <input ref={imageInput} hidden aria-label={t('选择文章图片', 'Choose an image')} type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={(event) => { void insertImage(event.target.files?.[0]); event.target.value = '' }} />
            <span className="notes-tools-spacer" aria-hidden="true" />
            <button type="button" onClick={() => editor?.chain().focus().undo().run()} aria-label={t('撤销', 'Undo')}><Undo2 size={18} /></button>
            <button type="button" onClick={() => editor?.chain().focus().redo().run()} aria-label={t('重做', 'Redo')}><Redo2 size={18} /></button>
          </fieldset>
          {loadError && <p className="notes-error" role="alert">{loadError}</p>}
          <EditorContent editor={editor} className="notes-editor" />
          <footer className="composer-publication">
            {syncPending && <p className="notes-writing-hint" role="status">
              {t('私稿尚未同步，请在写作台检查连接。', 'Draft sync is pending. Check your connection at the desk.')}
            </p>}
            <button type="button" className="notes-detail-action" disabled={busy} onClick={() => void publish()}>
              {publishing ? t('正在发表…', 'Publishing…') : hasPublicVersion ? t('发布更新', 'Publish update') : t('公开发表', 'Publish publicly')}<ArrowUpRight size={17} aria-hidden="true" />
            </button>
            {publishMessage && <p className="notes-writing-hint composer-publish-feedback" role="status">{publishMessage}</p>}
          </footer>
        </div>
      </section>
      <dialog ref={leaveDialog} className="notes-leave-dialog" aria-labelledby="notes-leave-title" onClose={() => { if (blocker.state === 'blocked') blocker.reset() }}>
        <h2 id="notes-leave-title">{t('还有修改尚未保存', 'Save your changes?')}</h2>
        <p>{t('可以先保存在这台设备再离开，或继续编辑。', 'Save a draft on this device before leaving, or keep writing.')}</p>
        {saveState === 'error' && <p className="notes-error" role="alert">{t('保存失败。内容仍在编辑器中，请重试或复制备份。', 'Could not save. Your work is still here. Try again or copy it first.')}</p>}
        <div className="notes-leave-actions">
          <form method="dialog"><button type="submit" className="notes-detail-action" autoFocus>{t('继续编辑', 'Keep writing')}</button></form>
          <button type="button" className="notes-save-button" disabled={leaving} onClick={() => void saveAndLeave()}>{leaving ? t('正在保存…', 'Saving…') : t('保存后离开', 'Save and leave')}</button>
        </div>
        <button type="button" className="notes-text-button" disabled={leaving || pendingImages > 0} onClick={() => { if (blocker.state === 'blocked') blocker.proceed() }}>{t('放弃尚未保存的修改并离开', 'Discard unsaved changes and leave')}</button>
      </dialog>
    </main>
  )
}
