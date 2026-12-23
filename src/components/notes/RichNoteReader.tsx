import { useEffect, useState } from 'react'
import { EditorContent, useEditor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import { contentWithLocalImages } from '../../lib/localNotes'
import { contentWithCloudImages } from '../../lib/cloudNotes'
import type { AnyLibraryNote } from '../../lib/useNotesLibrary'
import { LocalImage } from './LocalImage'

type RichNote = Exclude<AnyLibraryNote, { source: 'seed' }>

export default function RichNoteReader({ note }: { note: RichNote }) {
  return note.source === 'public' ? <PublishedReader key={note.rev} note={note} /> : <StoredReader note={note} />
}

function PublishedReader({ note }: { note: Extract<RichNote, { source: 'public' }> }) {
  const editor = useEditor({
    extensions: [StarterKit, LocalImage],
    content: note.content,
    editable: false,
    editorProps: { attributes: { class: 'content-prose outline-none' } },
  })
  return <EditorContent editor={editor} />
}

function StoredReader({ note }: { note: Exclude<RichNote, { source: 'public' }> }) {
  const [status, setStatus] = useState<'loading' | 'ready' | 'image-error'>('loading')
  const editor = useEditor({
    extensions: [StarterKit, LocalImage],
    editable: false,
    editorProps: { attributes: { class: 'content-prose outline-none' } },
  })

  useEffect(() => {
    if (!editor) return
    let active = true
    let objectUrls: string[] = []
    setStatus('loading')

    async function loadContent() {
      try {
        const resolved = note.source === 'local'
          ? await contentWithLocalImages(note.content)
          : { content: await contentWithCloudImages(note.content, note.id), urls: [] }
        if (active && !editor!.isDestroyed) {
          objectUrls = resolved.urls
          editor!.commands.setContent(resolved.content, { emitUpdate: false })
          setStatus('ready')
        } else resolved.urls.forEach(url => URL.revokeObjectURL(url))
      } catch {
        if (active && !editor!.isDestroyed) {
          editor!.commands.setContent(note.content, { emitUpdate: false })
          setStatus('image-error')
        }
      }
    }

    void loadContent()
    return () => {
      active = false
      objectUrls.forEach(url => URL.revokeObjectURL(url))
    }
  }, [editor, note])

  if (status === 'loading') return <p className="notes-loading" role="status">正在打开这篇记录…</p>
  return <>
    {status === 'image-error' && <p className="notes-error" role="alert">图片暂时无法加载，文字内容仍可阅读。请稍后刷新重试。</p>}
    <EditorContent editor={editor} />
  </>
}
