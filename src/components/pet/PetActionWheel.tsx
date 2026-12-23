import { AlarmClock, CircleQuestionMark, Coffee, Feather, Footprints, Frown, Moon, Music2, PartyPopper, Send, Smile, Star, Wind, Zap } from 'lucide-react'
import type { CSSProperties } from 'react'
import { huiAssets, type Gesture, type WheelAction } from './huiAssets'
import './pet-action-wheel.css'

const actionChoices = [
  { id: 'curious', label: '发呆回神', icon: CircleQuestionMark },
  { id: 'plane', label: '放纸飞机', icon: Send },
  { id: 'star', label: '星落掌心', icon: Star },
  { id: 'cup', label: '捧杯小啜', icon: Coffee },
  { id: 'breeze', label: '发梢起风', icon: Wind },
  { id: 'clap', label: '雀跃拍手', icon: PartyPopper },
  { id: 'startle', label: '吓一小跳', icon: Zap },
  { id: 'pout', label: '鼓腮抱臂', icon: Frown },
  { id: 'beat', label: '听歌踩拍', icon: Music2 },
  { id: 'doze', label: '差点睡着', icon: AlarmClock },
  { id: 'tiptoe', label: huiAssets.gestures.tiptoe?.label ?? '踮踮脚', icon: Footprints },
  { id: 'tilt', label: '歪头眨眼', icon: Smile },
  { id: 'yawn', label: '掩嘴哈欠', icon: Moon },
  { id: 'bow', label: '轻鞠躬', icon: Feather },
] as const
const actions = actionChoices.filter(({ id }) => huiAssets.gestures[id])

export type ActionWheelProps = {
  onChooseAction: (action: WheelAction) => void
  autoIdle: boolean
  onToggleAutoIdle: () => void
  activeGesture: Gesture | undefined
  gestureStarted: boolean
  failedAction: Gesture | undefined
  queuedAction: WheelAction | undefined
  reducedMotion: boolean
}

export function PetActionWheel({ onChooseAction, autoIdle, onToggleAutoIdle, activeGesture, gestureStarted, failedAction, queuedAction, reducedMotion }: ActionWheelProps) {
  const current = actions.find(action => action.id === activeGesture)
  const failed = actions.find(action => action.id === failedAction)
  const queued = actions.find(action => action.id === queuedAction)
  let feedback = '点选一个动作'
  if (failed) feedback = `${failed.label}加载失败，再点一次重试`
  if (current) feedback = `${gestureStarted ? '正在播放' : '准备中'} · ${current.label}`
  if (queued) feedback = `接下来 · ${queued.label}`
  if (reducedMotion) feedback = '系统已开启减少动态，惠会保持站姿。'

  return <div className="hui-wheel">
    <div className="hui-wheel__rim" data-count={actions.length} role="group" aria-label="选择惠的动作">
      <div className="hui-wheel__face">
        {actions.map(({ id, label, icon: Icon }, index) =>
          <button key={id} type="button" className="hui-wheel__sector"
            style={actions.length === 8 ? { '--wheel-angle': `${index * 45}deg` } as CSSProperties : undefined}
            data-action={id} data-active={activeGesture === id} data-queued={queuedAction === id}
            disabled={reducedMotion} onClick={() => onChooseAction(id)}>
            <span className="hui-wheel__caption">
              <Icon size={22} strokeWidth={1.65} aria-hidden="true" />
              <span className="hui-wheel__label">{label}</span>
            </span>
          </button>
        )}
      </div>
      <span className="hui-wheel__hub" aria-hidden="true" />
    </div>
    <p className="hui-wheel__feedback" role="status">{feedback}</p>
    <button type="button" role="switch" className="hui-wheel__switch" aria-checked={autoIdle}
      disabled={reducedMotion} onClick={onToggleAutoIdle}>
      随机小动作<span className="hui-wheel__track" aria-hidden="true" />
    </button>
    {import.meta.env.DEV && huiAssets.gestures.plane && <a className="hui-wheel__study" href="/design-assets/hui-dsh-actions/" target="_blank" rel="noopener">放大看新动作 ↗</a>}
  </div>
}
