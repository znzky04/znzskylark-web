import { huiAssets } from './huiAssets'

type Props = {
  state: 'idle' | 'music' | 'sleeping'
  reducedMotion: boolean
  className?: string
}

export function HuiSprite({ state, reducedMotion, className }: Props) {
  const still = huiAssets.standing
  const clip = state === 'sleeping' ? 'sleep' : state
  return <img className={className} data-hui-state={state}
    src={reducedMotion ? still : huiAssets[clip]}
    alt="" draggable={false}
    onError={event => {
      const image = event.currentTarget
      if (image.getAttribute('src') !== still) image.src = still
    }}
  />
}
