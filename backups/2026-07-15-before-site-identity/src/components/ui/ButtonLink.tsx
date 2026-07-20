import type { AnchorHTMLAttributes, PropsWithChildren } from 'react'
import { Link } from 'react-router-dom'
import type { LinkProps } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'

type ButtonLinkProps = PropsWithChildren<
  (
    | ({ to: string } & Omit<LinkProps, 'to'>)
    | ({ href: string } & AnchorHTMLAttributes<HTMLAnchorElement>)
  ) & {
    variant?: 'primary' | 'soft'
  }
>

const base =
  'inline-flex items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-semibold transition duration-300'
const variants = {
  primary: 'bg-[var(--ink)] text-[#081316] shadow-[0_12px_32px_rgba(244,198,106,0.2)] hover:-translate-y-0.5',
  soft: 'border border-[var(--line)] bg-white/7 text-[var(--ink)] backdrop-blur-md hover:border-[var(--gold)] hover:bg-white/12',
}

export function ButtonLink(props: ButtonLinkProps) {
  const variant = props.variant ?? 'primary'
  const className = `${base} ${variants[variant]} ${'className' in props && props.className ? props.className : ''}`

  if ('to' in props) {
    const { children, to, ...rest } = props
    return (
      <Link to={to} {...rest} className={className}>
        {children}
        <ArrowUpRight size={17} />
      </Link>
    )
  }

  const { children, href, ...rest } = props
  return (
    <a href={href} {...rest} className={className}>
      {children}
      <ArrowUpRight size={17} />
    </a>
  )
}
