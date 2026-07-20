import type { CSSProperties, PropsWithChildren } from 'react'

type PageShellProps = PropsWithChildren<{
  background?: string
}>

export function PageShell({ background, children }: PageShellProps) {
  return (
    <main
      className="relative z-10 min-h-screen pt-24"
      style={background ? ({ '--site-bg': `url(${background})` } as CSSProperties) : undefined}
    >
      {children}
    </main>
  )
}
