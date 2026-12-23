import { useState } from 'react'
import { Link } from 'react-router-dom'
import { RefreshCw } from 'lucide-react'
import { profile } from '../../content/profile'
import { projects } from '../../content/projects'
import { contactEmails, contactPhone, contactWechat, noteCategories } from '../../content/site'
import { refreshCloudLibrary, useCloudLibrarySnapshot } from '../../lib/cloudLibraryRuntime'
import { searchLibraryNotes, useNotesLibrary } from '../../lib/useNotesLibrary'

const home = '/'
const questions = [
  { question: '作者是谁？', match: /作者是谁|周恩泽是谁|介绍.*作者|关于作者/, answer: `${profile.name}在${profile.school}读${profile.major}。来翻翻他的自述吧。`, label: '关于周恩泽', to: home + '#bio' },
  { question: '先看哪个作品？', match: /^先看$|先看(?:哪个|什么)(?:作品|项目)|推荐.*(?:作品|项目)|代表作/, answer: '可以从语音驱动的 3D 角色开始。这是恩泽的毕业设计，把说话的声音变成角色的口型和表情。', label: '看角色面部动画', to: home + '#work/character/1' },
  { question: '怎么联系作者？', match: /怎么联系|如何联系|联系方式|邮箱|电话|手机号|微信/, answer: `邮箱 ${contactEmails[0]}，电话 ${contactPhone}，微信 ${contactWechat}。也可以在这里留言。`, label: '写公开留言', to: '/notes/new?category=messages' },
  { question: '你是谁？', match: /你是谁|你叫什么|惠是谁/, answer: '我是惠。借你一只耳机？我也能帮你找作品，或者记住刚读到的那一段。', label: '去私人电台', to: home + '#sound' },
  { question: '电台在哪里？', match: /^(?:私人电台|电台|听歌)$|电台在哪|在哪听歌|在哪里听歌|怎么听歌/, answer: '点「一起听歌」就能播放。可以看看恩泽给每首歌写的短评。', label: '打开私人电台', to: home + '#sound' },
]
const destinations = [
  { names: ['记录空间', '记录', '笔记'], label: '记录空间', to: '/notes' },
  { names: ['项目', '作品', '作品集'], label: '做过的项目', to: home + '#work' },
  { names: ['关于', '作者'], label: '关于周恩泽', to: home + '#bio' },
]

const cloudLabels = {
  connecting: '正在更新公开记录', online: '公开记录已同步', offline: '离线，显示本机记录',
  error: '公开记录暂未更新', unconfigured: '本机记录',
}

export default function PetGuide({ close }: { close: () => void }) {
  const [input, setInput] = useState('')
  const library = useNotesLibrary()
  const cloud = useCloudLibrarySnapshot()
  const query = input.trim().toLowerCase().replace(/[?？!！。]+$/, '').trim()
  const term = query.replace(/^(?:我想|请帮我|帮我|请)?(?:先看|看看|打开|找找|搜索)\s*/, '') || query
  const answer = query ? questions.find(item => item.match.test(query) || item.match.test(term)) : undefined
  const results: { to: string; label: string; kind: string }[] = []
  if (term && !answer) {
    const destination = destinations.find(item => item.names.includes(term))
    if (destination) results.push({ to: destination.to, label: destination.label, kind: '站内栏目' })
    const category = noteCategories.find(item => item.label === term)
    if (category) results.push({ to: '/notes?category=' + category.id, label: category.label, kind: '记录分类' })
    const profileText = [profile.name, profile.school, profile.major, profile.graduation, ...profile.focus].join(' ')
    if (profileText.toLowerCase().includes(term)) results.push({ to: home + '#bio', label: profile.name, kind: '个人档案' })
    for (const p of projects) {
      if ([p.title, p.purpose, p.summary, p.highlight, ...p.keywords].join(' ').toLowerCase().includes(term)) {
        results.push({ to: home + '#work/' + p.slug + '/1', label: p.title, kind: '作品' })
      }
    }
    const fullTextMatches = new Set(searchLibraryNotes(term, library))
    for (const note of library) {
      if (fullTextMatches.has(note) || note.categoryLabel.includes(term)) {
        results.push({ to: `/notes/${note.category}/${note.slug}`, label: note.title, kind: note.categoryLabel })
      }
    }
  }
  return <div className="hui-guide">
    <label className="hui-guide__input">
      <input type="search" aria-label="搜索项目、技能、记录或常见问题" value={input}
        onChange={event => setInput(event.target.value)} placeholder="试试 Unity、游戏笔记…" />
    </label>
    {!term && <div className="hui-guide__questions">
      {questions.slice(0, 3).map(q => <button type="button" key={q.question} onClick={() => setInput(q.question)}>{q.question}</button>)}
    </div>}
    <div aria-live="polite" className="hui-guide__results">
      {answer && <><p>{answer.answer}</p><Link reloadDocument={answer.to.startsWith('/#')} to={answer.to} onClick={close}>{answer.label} ↗</Link></>}
      {term && !answer && (results.length ? <>
        {results.slice(0, 7).map(result => <Link reloadDocument={result.to.startsWith('/#')} key={result.to} to={result.to} onClick={close}>
          <small>{result.kind}</small> {result.label}
        </Link>)}
        {results.length > 7 && <p>共 {results.length} 项，可以输入更具体的词。</p>}
      </> : <p>{cloud.status === 'connecting' ? '已有内容里还没找到。' : '还没找到，换个作品名或关键词试试。'}</p>)}
    </div>
    <div className="hui-guide__sync">
      <span role="status">{cloudLabels[cloud.status]}</span>
      {cloud.status !== 'unconfigured' && <button type="button" disabled={cloud.status === 'connecting'}
        aria-label="重新检查公开记录" title="重新检查公开记录" onClick={() => void refreshCloudLibrary()}><RefreshCw size={14}/></button>}
    </div>
  </div>
}
