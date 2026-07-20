type SectionTitleProps = {
  kicker: string
  title: string
  description?: string
}

export function SectionTitle({ kicker, title, description }: SectionTitleProps) {
  return (
    <div className="max-w-3xl">
      <p className="fine-label mb-3">{kicker}</p>
      <h2 className="balanced text-3xl font-black leading-tight text-[var(--ink)] sm:text-5xl">{title}</h2>
      {description ? <p className="pretty mt-4 max-w-2xl text-base leading-8 text-[var(--muted)]">{description}</p> : null}
    </div>
  )
}
