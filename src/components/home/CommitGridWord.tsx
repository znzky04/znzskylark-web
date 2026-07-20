import type { CSSProperties } from 'react'

const letterPatterns: Record<string, number[]> = {
  A: [1, 2, 3, 50, 100, 150, 200, 250, 300, 54, 104, 154, 204, 254, 304, 151, 152, 153],
  K: [0, 4, 50, 100, 150, 200, 250, 300, 151, 152, 103, 54, 203, 254, 304],
  L: [0, 50, 100, 150, 200, 250, 300, 301, 302, 303, 304],
  N: [0, 50, 100, 150, 200, 250, 300, 51, 102, 153, 204, 4, 54, 104, 154, 204, 254, 304],
  R: [0, 50, 100, 150, 200, 250, 300, 1, 2, 3, 54, 104, 151, 152, 153, 204, 254, 304],
  S: [1, 2, 3, 4, 50, 100, 151, 152, 153, 204, 254, 300, 301, 302, 303],
  Y: [0, 50, 101, 152, 202, 252, 302, 4, 54, 103],
  Z: [0, 1, 2, 3, 4, 54, 103, 152, 201, 250, 300, 301, 302, 303, 304],
}

type CommitCell = {
  active: boolean
  flash: boolean
  delay: string
  tone: string
}

export function CommitGridWord({ text }: { text: string }) {
  const cleanedText = text.toUpperCase().replace(/[^A-Z]/g, '')
  const width = Math.max(cleanedText.length * 6 + 1, 8)
  const height = 9
  const activeCells = new Set<number>()

  cleanedText.split('').forEach((char, charIndex) => {
    const pattern = letterPatterns[char] ?? []
    const offset = 1 + charIndex * 6

    pattern.forEach((position) => {
      const row = Math.floor(position / 50)
      const column = position % 50
      activeCells.add((row + 1) * width + column + offset)
    })
  })

  const cells: CommitCell[] = Array.from({ length: width * height }, (_, index) => {
    const active = activeCells.has(index)
    const seed = (index * 37 + cleanedText.length * 19) % 100
    return {
      active,
      flash: !active && seed % 11 === 0,
      delay: `${((seed % 16) * 0.045).toFixed(3)}s`,
      tone: ['#fff8df', '#ffd36f', '#8ff3d0', '#ffbad9'][seed % 4],
    }
  })

  return (
    <div
      className="commit-word"
      style={{
        gridTemplateColumns: `repeat(${width}, minmax(0, 1fr))`,
        gridTemplateRows: `repeat(${height}, minmax(0, 1fr))`,
      }}
      aria-hidden="true"
    >
      {cells.map((cell, index) => (
        <span
          key={index}
          className={[
            'commit-word__cell',
            cell.active ? 'commit-word__cell--active' : '',
            cell.flash ? 'commit-word__cell--flash' : '',
          ].join(' ')}
          style={{ animationDelay: cell.delay, '--commit-tone': cell.tone } as CSSProperties}
        />
      ))}
    </div>
  )
}
