import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { EditorContent, useEditor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import { Link, useBlocker, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ArrowUpRight, Bold, ChevronLeft, Heading2, ImagePlus, Italic, List, ListOrdered, Redo2, Save, Undo2 } from 'lucide-react'
import { allNoteCategories, reflectionCategory, type NoteCategoryId } from '../../content/site'
import { canonicalDraft, contentForStorage, forkDraft, makeNoteSlug, notesDb, noteVersion, optimizeImageForStorage, textFromContent, type LocalNote, type NoteVersion } from '../../lib/localNotes'
import { useLibraryNoteState } from '../../lib/useNotesLibrary'
import { getPrivateDraftSyncState, usePrivateDraftSync } from '../../lib/privateDraftSync'
import { hasPostEditKey, publishPublicPost } from '../../lib/publicPosts'
import { LocalImage } from './LocalImage'
import { NotFoundPage } from './NotFoundPage'
import { contentWithCloudImages, publishLocalNote, resolveDraftImages } from '../../lib/cloudNotes'
import { useCloudLibrarySnapshot } from '../../lib/cloudLibraryRuntime'
import { NoteLoadState } from './NoteLoadState'
import { useAuthorIdentity } from './useAuthorIdentity'
import '../../styles/journal-composer.css'

const emptyDocument = { type: 'doc', content: [{ type: 'paragraph' }] }

type SaveState = 'idle' | 'saving' | 'saved' | 'error'

export function NoteEditorPage() {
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
  const userId = useAuthorIdentity()
  const privateSync = usePrivateDraftSync()
  const cloud = useCloudLibrarySnapshot(userId && requestedCategory === reflectionCategory.id ? 'all' : 'journal')
  const remoteVersion = existing && existing.source !== 'seed' ? cloud.notes.find(note => note.id === existing.id) : undefined
  const writableExisting = existing?.source === 'local' || (existing?.source === 'cloud' && userId && existing.authorId === userId)
    || (existing?.source === 'public' && (privateSync.paired || (existing.category === 'messages' && hasPostEditKey(existing.id))))
    ? existing : undefined
  const generatedId = useRef(makeNoteSlug())
  const [category, setCategory] = useState<NoteCategoryId>(categoryIsValid ? requestedCategory : 'life')
  const [title, setTitle] = useState('')
  const [revision, setRevision] = useState(0)
  const [savedRevision, setSavedRevision] = useState(0)
  const revisionRef = useRef(0)
  const savedRevisionRef = useRef(0)
  const form = useRef({ title: '', category: categoryIsValid ? requestedCategory : 'life' as NoteCategoryId })
  const metadata = useRef<Pick<LocalNote, 'id' | 'slug' | 'createdAt'>>({ id: generatedId.current, slug: generatedId.current, createdAt: new Date().toISOString() })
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
  const [publishMessage, setPublishMessage] = useState<React.ReactNode>('')
  const [emptyHint, setEmptyHint] = useState(false)
  const titleInput = useRef<HTMLInputElement>(null)
  const [leaving, setLeaving] = useState(false)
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
    extensions: [StarterKit, LocalImage.configure({ allowBase64: false })],
    content: emptyDocument,
    editable: !slug,
    editorProps: {
      attributes: {
        class: 'notes-editor__content content-prose outline-none',
        role: 'textbox',
        'aria-label': '文章正文',
        'aria-multiline': 'true',
      },
    },
    onUpdate: markChanged,
  })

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
      ? resolveDraftImages(writableExisting, writableExisting.publication ?? remoteVersion)
      : writableExisting.source === 'cloud'
        ? contentWithCloudImages(writableExisting.content, writableExisting.id).then((content) => ({ content, urls: [] as string[] }))
        : Promise.resolve({ content: writableExisting.content, urls: [] as string[] })

    void contentPromise.then(({ content, urls }) => {
      loadContent(content, urls)
    }).catch(() => {
      if (!active) return
      loadContent(writableExisting.content, [])
      setLoadError('这篇记录里的图片暂时无法加载，已保留原文和图片引用。请稍后重试。')
    })

    return () => {
      active = false
    }
  }, [editor, initialized, writableExisting, remoteVersion])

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
        if (!cleanTitle && editor.isEmpty && !slug && savedRevisionRef.current === 0) {
          setSaveState('idle')
          return undefined
        }
        const saved = { ...metadata.current, category: form.current.category, title: cleanTitle || '未命名记录', content: contentForStorage(content), plainText, updatedAt: new Date().toISOString(), isDraft: true }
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
          const draft = { ...saved, publicPost: current?.publicPost ?? publicPost.current, publication: current?.publication ?? publication.current ?? (remoteVersion && noteVersion(remoteVersion)) }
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
          setLoadError('其他设备已经修改了原稿。这次编辑另存为冲突副本，两份内容都已保留。')
        }
        fromLocal.current = true
        savedRevisionRef.current = version
        lastSaved.current = note
        setSavedRevision(version)
        setSaveState('saved')
      } while (revisionRef.current > savedRevisionRef.current)
      if (mounted.current && note && (slug !== note.slug || requestedCategory !== note.category)) {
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
    if (goToWorkspace) setLeaving(true)
    try {
      const note = await persistLatest()
      if (!note) {
        if (goToWorkspace && !form.current.title.trim() && editor?.isEmpty) promptForContent()
        return false
      }
      if (goToWorkspace && mounted.current) navigate('/notes/author')
      return true
    } finally { if (goToWorkspace) setLeaving(false) }
  }

  async function publish() {
    if (publishLock.current || composingRef.current) return
    publishLock.current = true
    setPublishing(true)
    setPublishMessage('')
    let uploaded = false
    try {
      const note = await persistLatest()
      if (!note) {
        if (!form.current.title.trim() && editor?.isEmpty) promptForContent()
        else setPublishMessage('草稿保存失败，请检查浏览器存储空间后重试发布。')
        return
      }
      if (!getPrivateDraftSyncState().paired && note.category !== 'messages') {
        setPublishMessage('请先配对站主设备。')
        return
      }
      const publishRevision = savedRevisionRef.current
      let publicSlug = note.slug
      if (!note.publicPost && remoteVersion && userId === remoteVersion.authorId) {
        if (await publishLocalNote(note) !== 'synced') throw new Error('这篇已有公开文章暂时无法更新。')
      } else {
        const post = await publishPublicPost(note)
        publicPost.current = { id: post.id, rev: post.rev }
        publicSlug = post.slug
      }
      uploaded = true
      const snapshot = noteVersion(note)
      publication.current = snapshot
      await notesDb.transaction('rw', notesDb.notes, async () => {
        const current = await notesDb.notes.get(note.id)
        if (current) await notesDb.notes.update(note.id, { publicPost: publicPost.current, publication: snapshot, isDraft: current.updatedAt !== note.updatedAt })
      })
      if (mounted.current && !pendingImageJobs.current.size && revisionRef.current === publishRevision) {
        navigate(`/notes/${note.category}/${publicSlug}`, { state: location.state })
      } else if (mounted.current) setPublishMessage('已发布所选版本。之后的修改留在本机草稿。')
    } catch (error) {
      setPublishMessage(uploaded ? '公开文章已发表，本机状态更新失败。请刷新后检查。' :
        (error instanceof Error ? error.message + ' ' : '') + '发表未完成，本机草稿已保留。')
    } finally {
      publishLock.current = false
      if (mounted.current) setPublishing(false)
    }
  }

  const autosave = useEffectEvent(() => { void saveNote(false) })
  useEffect(() => {
    if (!dirty || composing || !initialized) return
    const timer = window.setTimeout(autosave, 1500)
    return () => window.clearTimeout(timer)
  }, [revision, dirty, composing, initialized])

  const blocker = useBlocker(() => revisionRef.current > savedRevisionRef.current || pendingImageJobs.current.size > 0)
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
    setLeaving(true)
    try {
      const saved = await persistLatest()
      if (saved && blocker.state === 'blocked' && revisionRef.current === savedRevisionRef.current && !pendingImageJobs.current.size) {
        blocker.proceed()
      }
    } finally { setLeaving(false) }
  }

  async function insertImage(file?: File) {
    if (!file || !editor || !initialized) return
    if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type)) {
      setLoadError('请插入 JPEG、PNG、WebP 或 GIF 图片。')
      return
    }
    if (file.size > 10 * 1024 * 1024) {
      setLoadError('图片超过 10 MB，请先压缩后再插入。')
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
        imageUrls.current.push(url)
        editor.commands.insertContent({ type: 'image', attrs: { src: url, assetId } })
        setLoadError('')
      } catch {
        if (url) URL.revokeObjectURL(url)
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

  if (!privateSync.paired && (requestedCategory !== 'messages' || category !== 'messages')) {
    if (privateSync.status === 'checking') return <NoteLoadState error={false} retry={retry} />
    return <main className="notes-library page-width">
      <h1 className="notes-state-heading">这个板块仅供站主写作</h1>
      <Link className="notes-back-link" to="/notes/new?category=messages">给我留言</Link>{' · '}
      <Link className="notes-back-link" to="/notes/author">站主配对</Link>
    </main>
  }
  if (!categoryIsValid || (slug && existing?.source === 'seed')) return <NotFoundPage />
  if ((existing?.source === 'cloud' || existing?.source === 'public') && !writableExisting) {
    if (existing.source === 'cloud' ? userId === undefined : privateSync.status === 'checking') return <NoteLoadState error={false} retry={retry} />
    return <main className="notes-library page-width">
      <h1 className="notes-state-heading">这篇记录可在发表时的浏览器编辑</h1>
      <Link className="notes-back-link" to={`/notes/${existing.category}/${existing.slug}`}>阅读公开文章</Link>
    </main>
  }
  if (slug && !initialized && !existing && (loading || error)) return <NoteLoadState error={error} retry={retry} />
  if (slug && !initialized && !existing) return <NotFoundPage />

  const statusText = {
    idle: pendingImages ? '正在处理图片' : dirty ? '有修改，等待自动保存' : '自动保存已开启',
    saving: pendingImages ? '正在处理图片' : '正在保存',
    saved: dirty ? '有修改，等待自动保存' : '已保存到这台设备',
    error: '保存失败，请重试',
  }[saveState]

  const hasPublicVersion = Boolean(publication.current || remoteVersion)

  return (
    <main className="notes-writing-shell page-width journal-composer" onCompositionStart={() => { composingRef.current = true; setComposing(true) }} onCompositionEnd={() => { composingRef.current = false; setComposing(false) }} onKeyDown={(event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
        event.preventDefault()
        if (!event.nativeEvent.isComposing && !composingRef.current) void saveNote(false)
      }
    }}>
      <section className="notes-writing-sheet" aria-label="文章编辑器">
        <header className="notes-writing-toolbar">
          <Link to="/notes/author" className="notes-tool-button" aria-label="返回写作区">
            <ChevronLeft size={18} /><span>写作区</span>
          </Link>
          <label className="composer-category"><span>分类</span><select aria-label="文章分类" disabled={!initialized || !privateSync.paired} value={category} onChange={(event) => { const value = event.target.value as NoteCategoryId; form.current.category = value; setCategory(value); markChanged() }} className="notes-category-select">
            {allNoteCategories.filter(item => privateSync.paired || item.id === 'messages').map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
          </select></label>
          <span className={`notes-save-status ${saveState === 'error' ? 'notes-error' : ''}`} role="status">{!initialized ? '正在读取记录' : composing ? '正在输入，完成后自动保存' : statusText}</span>
          <button type="button" disabled={!initialized || leaving || composing || publishing} onClick={() => void saveNote(true)} className="notes-save-button"><Save size={15} />{leaving ? '正在保存…' : '保存草稿'}</button>
        </header>

        <div className="composer-spine">
          <div className="composer-spine-cover">
            <h1 className="writing-heading">{slug ? '编辑记录' : '新建记录'}</h1>
            <span className="composer-paper-fold" aria-hidden="true" />
          </div>
        </div>
        <div className="notes-writing-body">
          <label className="composer-title-label" htmlFor="journal-note-title">标题</label>
          {emptyHint && <p id="journal-empty-hint" className="notes-error" role="alert">请先写下标题、正文或插入图片。</p>}
          <input
            ref={titleInput}
            aria-describedby={emptyHint ? 'journal-empty-hint' : undefined}
            id="journal-note-title"
            value={title}
            disabled={!initialized}
            onChange={(event) => { form.current.title = event.target.value; setTitle(event.target.value); markChanged() }}
            className="notes-title-input"
            placeholder="写下一个标题"
            aria-label="文章标题"
          />
          <fieldset className="notes-editor-tools" disabled={!initialized} aria-label="编辑工具">
            <span className="composer-tools-label" aria-hidden="true">正文</span>
            <button type="button" onClick={() => editor?.chain().focus().toggleBold().run()} className={editor?.isActive('bold') ? 'is-active' : ''} aria-pressed={Boolean(editor?.isActive('bold'))} aria-label="加粗"><Bold size={17} /></button>
            <button type="button" onClick={() => editor?.chain().focus().toggleItalic().run()} className={editor?.isActive('italic') ? 'is-active' : ''} aria-pressed={Boolean(editor?.isActive('italic'))} aria-label="斜体"><Italic size={17} /></button>
            <button type="button" onClick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()} className={editor?.isActive('heading', { level: 2 }) ? 'is-active' : ''} aria-pressed={Boolean(editor?.isActive('heading', { level: 2 }))} aria-label="小标题"><Heading2 size={18} /></button>
            <button type="button" onClick={() => editor?.chain().focus().toggleBulletList().run()} className={editor?.isActive('bulletList') ? 'is-active' : ''} aria-pressed={Boolean(editor?.isActive('bulletList'))} aria-label="无序列表"><List size={18} /></button>
            <button type="button" onClick={() => editor?.chain().focus().toggleOrderedList().run()} className={editor?.isActive('orderedList') ? 'is-active' : ''} aria-pressed={Boolean(editor?.isActive('orderedList'))} aria-label="有序列表"><ListOrdered size={18} /></button>
            <button type="button" className="notes-image-button" aria-label="插入图片" onClick={() => imageInput.current?.click()}><ImagePlus size={18} /></button>
            <input ref={imageInput} hidden aria-label="选择文章图片" type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={(event) => { void insertImage(event.target.files?.[0]); event.target.value = '' }} />
            <span className="notes-tools-spacer" aria-hidden="true" />
            <button type="button" onClick={() => editor?.chain().focus().undo().run()} aria-label="撤销"><Undo2 size={18} /></button>
            <button type="button" onClick={() => editor?.chain().focus().redo().run()} aria-label="重做"><Redo2 size={18} /></button>
          </fieldset>

          {loadError ? <p className="notes-error" role="alert">{loadError}</p> : null}
          <EditorContent editor={editor} className="notes-editor" />
          <footer className="composer-publication">
            <button type="button" className="notes-detail-action" disabled={!initialized || composing || leaving || publishing} onClick={() => void publish()}>{publishing ? '正在发表…' : hasPublicVersion ? '发布更新' : '公开发表'}<ArrowUpRight size={17} aria-hidden="true" /></button>
            {publishMessage && <p className="notes-writing-hint composer-publish-feedback" role="status">{publishMessage}</p>}
          </footer>
        </div>
      </section>
      <dialog ref={leaveDialog} className="notes-leave-dialog" aria-labelledby="notes-leave-title" onClose={() => { if (blocker.state === 'blocked') blocker.reset() }}>
        <h2 id="notes-leave-title">还有修改尚未保存</h2>
        <p>可以先保存在这台设备再离开，或继续编辑。</p>
        {saveState === 'error' ? <p className="notes-error" role="alert">保存失败，内容仍在编辑器中。请重试，或继续编辑后复制备份。</p> : null}
        <div className="notes-leave-actions"><form method="dialog"><button type="submit" className="notes-detail-action" autoFocus>继续编辑</button></form><button type="button" className="notes-save-button" disabled={leaving} onClick={() => void saveAndLeave()}>{leaving ? '正在保存…' : '保存后离开'}</button></div>
        <button type="button" className="notes-text-button" disabled={leaving || pendingImages > 0} onClick={() => { if (blocker.state === 'blocked') blocker.proceed() }}>放弃尚未保存的修改并离开</button>
      </dialog>
    </main>
  )
}
