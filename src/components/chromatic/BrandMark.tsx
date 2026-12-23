import { useId } from 'react'

export type BrandVariant = 'flux' | 'pulse' | 'prism'

export function BrandMark({ variant = 'flux', className = '' }: { variant?: BrandVariant; className?: string }) {
  const id = useId().replaceAll(':', '')
  return (
    <svg className={className} viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="8" y1="8" x2="56" y2="60" gradientUnits="userSpaceOnUse">
          <stop stopColor={variant === 'pulse' ? '#ff542e' : variant === 'prism' ? '#b6fff1' : '#5cfff0'} />
          <stop offset="1" stopColor={variant === 'pulse' ? '#ff2b92' : variant === 'prism' ? '#aa86ff' : '#4380ff'} />
        </linearGradient>
      </defs>
      {variant === 'flux' ? <>
        <path fill={`url(#${id})`} d="M5 15C19 15 27 19 33 28L57 8C58 21 53 30 43 35L59 39L46 46C36 51 28 48 23 40C17 31 11 28 3 27L21 25C16 20 10 17 5 15Z" />
        <path fill="currentColor" d="M26 43C31 49 38 51 45 50C37 58 27 57 20 53L26 43Z" />
        <path d="M40 31L51 21" stroke="#071b28" strokeWidth="2.3" strokeLinecap="round" />
      </> : variant === 'pulse' ? <>
        <path fill="currentColor" d="M7 11H47L35 24H20L7 11Z" />
        <path fill={`url(#${id})`} d="M52 7L59 14L26 51H6L39 14L52 7Z" />
        <path fill="currentColor" d="M29 41H49L59 53H18L29 41Z" />
        <path fill={`url(#${id})`} d="M38 29L58 25L49 36L38 29Z" />
      </> : <>
        <path fill={`url(#${id})`} d="M32 5L42 24L58 16L51 40L32 59L13 40L6 16L22 24L32 5Z" />
        <path fill="#211044" d="M32 17L38 30L32 48L26 30L32 17Z" />
        <path d="M10 20L26 30M54 20L38 30M15 40L26 35M49 40L38 35" stroke="#211044" strokeWidth="2" />
      </>}
    </svg>
  )
}
