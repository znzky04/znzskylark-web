import { usePrivateDraftSync } from '../../lib/privateDraftSync'
import { useEffect, useRef, useState } from 'react'
import { Link, Outlet, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { useNotesInCategory } from '../../lib/useNotesLibrary'
import { refreshCloudLibrary, useCloudLibrarySnapshot } from '../../lib/cloudLibraryRuntime'
import { refreshPublicPosts, usePublicPosts } from '../../lib/publicPosts'
import { NoteCard } from './NoteCard'
import '../../styles/reflections.css'

const reflectionsPath = '/notes/reflections'

export function NotesCategoryLayout() {
  const { category } = useParams()
  return category === 'reflections' ? <ReflectionGate /> : <Outlet />
}

function ReflectionGate() {
  const [entered, setEntered] = useState(false)
  const readingArea = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (entered) readingArea.current?.focus({ preventScroll: true })
  }, [entered])

  if (entered) return <div ref={readingArea} tabIndex={-1} className="reflection-reading-area"><Outlet /></div>

  return (
    <main className="reflection-page">
      <section className="reflection-letter" aria-labelledby="reflection-title">
        <h1 id="reflection-title">我眼中的我</h1>
        <div className="reflection-letter-body">
          <p>你好，你能点进这里大概率是碰巧看到了而感到好奇才点进来的，这里的话都是我平时无法说出口，无法自己表达出来但是又做不到一直憋在心里的一些真心话，所以记录在这里。</p>
          <p>如果你不认识我，不期待了解到日常生活中我的真实想法，这些东西不建议观看，对你不会有任何帮助；</p>
          <p>如果你认识我并且愿意看到较为丑陋，脆弱的我，你可以尝试看看，你也许会对我产生很多不一样的看法，无论怎么样，这些文字写的都是当时的我，不一定是现在的我，请你酌情斟酌真正的我是什么样的，我没有资格尝试约束你的任何行为，你可自作评判，感谢你看到这里，起码你有一瞬间对我产生了一丝好奇。</p>
        </div>
        <div className="reflection-choices">
          <button type="button" onClick={() => setEntered(true)}>继续读 <ArrowRight size={16} aria-hidden="true" /></button>
          <Link to="/notes">回到记录空间</Link>
        </div>
      </section>
    </main>
  )
}

export function ReflectionsIndex() {
  const { paired } = usePrivateDraftSync()
  const notes = useNotesInCategory('reflections')
  const { status } = useCloudLibrarySnapshot('all')
  const posts = usePublicPosts('reflections')
  return (
    <main className="reflection-page">
      <section className="reflection-letter" aria-labelledby="reflections-heading">
        <Link className="reflection-back" to="/notes"><ArrowLeft size={15} aria-hidden="true" />回到记录空间</Link>
        <h1 id="reflections-heading">我眼中的我</h1>
        {paired && <Link to="/notes/new?category=reflections" className="reflection-back">写一篇手记 <ArrowRight size={15} aria-hidden="true" /></Link>}
        {notes.length ? <div className="reflection-entries">
          {notes.map(note => <NoteCard key={note.slug} note={note} returnTo={reflectionsPath} />)}
        </div> : status === 'connecting' || posts.status === 'loading' ? <p className="reflection-empty" role="status">正在读取公开手记…</p>
          : posts.status === 'error' || status === 'error' || status === 'offline' ? <div className="reflection-empty" role="status">
            <p>暂时无法读取公开手记。</p><button type="button" onClick={() => { void refreshCloudLibrary(); void refreshPublicPosts('reflections') }}>重新加载</button>
          </div> : <p className="reflection-empty">这里还没有公开的手记。</p>}
      </section>
    </main>
  )
}
