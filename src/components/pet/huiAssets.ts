type Clip = { src: string; video?: string; ms: number; label?: string }
type CommonGesture = 'peek' | 'jump' | 'bow'
type SkinGesture = 'tilt' | 'tiptoe' | 'breeze' | 'clap' | 'pout' | 'startle' | 'curious' | 'beat'
  | 'plane' | 'star' | 'cup' | 'doze' | 'yawn'
export type Gesture = CommonGesture | SkinGesture
export type WheelAction = Exclude<Gesture, 'peek' | 'jump'>
type HuiSkin = {
  wideBody: boolean
  standing: string
  farewell?: Clip
  idle: string
  music: string
  sleep: string
  gestures: Record<CommonGesture, Clip> & Partial<Record<SkinGesture, Clip>>
}

export const huiAssets: HuiSkin = {
  wideBody: true,
  standing: '/assets/hui/site/standing.png',
  farewell: { src: '/assets/hui/site/farewell.webp', ms: 1360 },
  idle: '/assets/hui/site/idle.webp',
  music: '/assets/hui/site/music.webp',
  sleep: '/assets/hui/site/sleep.webp',
  gestures: {
    peek: { src: '/assets/hui/standing-v2/peek.webp', ms: 1560 },
    jump: { src: '/assets/hui/site/jump.webp', ms: 1000 },
    bow: { src: '/assets/hui/site/bow.webp', ms: 2163 },
    plane: { src: '/assets/hui/site/plane.webp', video: '/assets/hui/site/plane.webm', ms: 3880 },
    cup: { src: '/assets/hui/site/cup.webp', video: '/assets/hui/site/cup.webm', ms: 4440 },
    star: { src: '/assets/hui/site/star.webp', video: '/assets/hui/site/star.webm', ms: 4440 },
    doze: { src: '/assets/hui/site/doze.webp', ms: 4434 },
    yawn: { src: '/assets/hui/site/yawn.webp', video: '/assets/hui/site/yawn.webm', ms: 4640 },
    curious: { src: '/assets/hui/site/curious.webp', ms: 2970 },
    beat: { src: '/assets/hui/site/beat.webp', ms: 2752 },
  },
}

export const idleActions: readonly WheelAction[] = huiAssets.gestures.cup
  ? ['cup', 'yawn']
  : [huiAssets.gestures.clap ? 'clap' : 'breeze', 'tiptoe']
export const greetings: readonly WheelAction[] = [huiAssets.gestures.tilt ? 'tilt' : 'curious', 'bow']
