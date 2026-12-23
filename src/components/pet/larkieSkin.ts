export type PetVisualState = 'idle' | 'curious' | 'flutter' | 'ring' | 'happy' | 'sleeping' | 'music'

// A skin can ship stills first and add animation per expression later.
type Expression = { still: string; animated?: string }
const sprite = (name: string): Expression => ({
  still: `/images/larkie/larkie-${name}.webp`,
  animated: `/images/larkie/larkie-${name}-animated.webp`,
})
export const larkieSkin: Record<PetVisualState, Expression> = {
  idle: sprite('idle'), curious: sprite('curious'), flutter: sprite('happy'),
  ring: sprite('ring'), happy: sprite('happy'), sleeping: sprite('sleeping'), music: sprite('music'),
}

export function portraitFor(state: PetVisualState, reducedMotion: boolean) {
  const expression = larkieSkin[state]
  return (!reducedMotion && expression.animated) || expression.still
}
