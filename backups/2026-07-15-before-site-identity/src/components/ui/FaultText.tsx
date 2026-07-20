type FaultTextProps = {
  children: string
  className?: string
}

export function FaultText({ children, className = '' }: FaultTextProps) {
  return (
    <span className={`fault-text ${className}`} data-text={children}>
      <span className="fault-text__slice fault-text__slice--one">{children}</span>
      <span className="fault-text__slice fault-text__slice--two">{children}</span>
      <span className="fault-text__slice fault-text__slice--three">{children}</span>
      {children}
    </span>
  )
}
