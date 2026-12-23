import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { PencilLine, Play } from 'lucide-react'
import { useAudioRuntime } from '../audio/audioRuntime'
import { readRadioBookmark, saveRadioBookmark, type RadioBookmarkValue } from '../audio/radioBookmarks'
import '../../styles/radio-bookmark-edit.css'

function clockTime(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}

export function RadioBookmark({ onPlay }: { onPlay: (at: number) => void }) {
  const { mediaRef, track } = useAudioRuntime()
  const [saved, setSaved] = useState<RadioBookmarkValue>(() => readRadioBookmark(track.src, track.duration) ?? { at: track.bookmark.at, note: '' })
  const [draft, setDraft] = useState<RadioBookmarkValue | null>(null)
  const [notice, setNotice] = useState('')
  const rail = useRef<HTMLDivElement>(null)
  const opener = useRef<HTMLButtonElement | null>(null)
  const noteFirst = useRef(false)
  const range = useRef<HTMLInputElement>(null)
  const text = useRef<HTMLTextAreaElement>(null)
  const editing = draft !== null
  const shown = (draft ?? saved).at
  const cue = clockTime(shown)
  const percent = `${shown / track.duration * 100}%`

  useEffect(() => {
    const media = mediaRef.current
    if (!media) return
    const update = () => rail.current?.style.setProperty('--played', `${Math.min(100, media.currentTime / track.duration * 100)}%`)
    update()
    const events = ['timeupdate', 'seeking', 'emptied']
    events.forEach(event => media.addEventListener(event, update))
    return () => events.forEach(event => media.removeEventListener(event, update))
  }, [mediaRef, track.duration])

  useEffect(() => {
    if (editing) (noteFirst.current ? text : range).current?.focus({ preventScroll: true })
  }, [editing])

  function startEditing(event: MouseEvent<HTMLButtonElement>, writeNote: boolean) {
    opener.current = event.currentTarget
    noteFirst.current = writeNote
    if (editing) {
      (writeNote ? text : range).current?.focus({ preventScroll: true })
      return
    }
    const media = mediaRef.current
    const at = !writeNote && media && (media.currentTime > 0 || !media.paused) ? media.currentTime : saved.at
    setDraft({ at: Math.min(track.duration - 1, Math.floor(at)), note: saved.note })
    setNotice('')
  }

  function finishEditing(bookmark?: RadioBookmarkValue) {
    if (bookmark) {
      const next = { ...bookmark, note: bookmark.note.trim() }
      setSaved(next)
      const persisted = saveRadioBookmark(track.src, next)
      setNotice(persisted ? `${clockTime(next.at)} 的书签已存到本机。` : '浏览器存储不可用，更改仅在此页保留。')
    }
    setDraft(null)
    opener.current?.focus({ preventScroll: true })
  }

  return <>
    <div className="ss-ruler" ref={rail}>
      <div className="ss-bookmark-anchor" aria-hidden="true" style={{ left: percent }} />
      <button type="button" className="ss-bookmark ss-bookmark-positioned" onClick={() => onPlay(shown)}
        style={{ left: `clamp(0px, calc(${percent} - 12px), calc(100% - 106px))` }}
        aria-label={`从 ${cue} 听《${track.label}》`}>
        <span className="ss-bookmark-label"><Play size={12} fill="currentColor" aria-hidden="true" />从这里听</span>
        <strong>{cue}</strong>
      </button>
      <div className="ss-ticks" aria-hidden="true" style={{ backgroundSize: `${5 / track.duration * 100}% 100%` }} />
      <div className="ss-elapsed" aria-hidden="true" />
      <div className="ss-times" aria-hidden="true">
        <span>0:00</span>
        {Array.from({ length: Math.floor((track.duration - 20) / 60) }, (_, i) =>
          <span key={i} style={{ left: `${(i + 1) * 60 / track.duration * 100}%` }}>{i + 1}:00</span>)}
        <span>{clockTime(track.duration)}</span>
      </div>
    </div>
    {!editing && (saved.note
      ? <details className="ss-bookmark-note"><summary title="展开或收起听感"><span>{saved.note}</span></summary></details>
      : track.bookmark.note && <p className="ss-bookmark-invite">{track.bookmark.note}</p>)}
    <div className="ss-edit-tools">
      <button type="button" aria-expanded={editing} aria-controls="ss-edit-bookmark"
        onClick={event => startEditing(event, false)}>
        <PencilLine size={15} aria-hidden="true" />重新标记
      </button>
      <button type="button" aria-expanded={editing} aria-controls="ss-edit-bookmark"
        onClick={event => startEditing(event, true)}>{saved.note ? '编辑听感' : '写听感'}</button>
      <span className="ss-edit-notice" role="status">{notice}</span>
    </div>
    {editing && <div className="ss-edit-panel" id="ss-edit-bookmark"
      onKeyDown={event => { if (event.key === 'Escape' && !event.nativeEvent.isComposing) finishEditing() }}>
      <label htmlFor="ss-edit-second">书签位置 <strong>{cue}</strong></label>
      <input id="ss-edit-second" type="range" ref={range} min="0" max={track.duration - 1} step="1"
        value={shown} aria-valuetext={cue} onChange={event => setDraft({ ...draft, at: event.currentTarget.valueAsNumber })} />
      <label htmlFor="ss-edit-note">这段的听感</label>
      <textarea id="ss-edit-note" ref={text} rows={2} value={draft.note} placeholder="听到这里，你想记住什么？"
        onChange={event => setDraft({ ...draft, note: event.currentTarget.value })} />
      <div className="ss-edit-actions">
        <button className="ss-edit-save" type="button" onClick={() => finishEditing(draft)}>保存书签</button>
        <button type="button" onClick={() => finishEditing()}>取消</button>
        {draft.note && <button type="button" onClick={() => { setDraft({ ...draft, note: '' }); text.current?.focus() }}>清空听感</button>}
        {draft.at !== track.bookmark.at && <button className="ss-edit-restore" type="button"
          onClick={() => finishEditing({ ...draft, at: track.bookmark.at })}>恢复默认位置</button>}
      </div>
    </div>}
  </>
}
