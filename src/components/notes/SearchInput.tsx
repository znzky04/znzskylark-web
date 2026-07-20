import { Search } from 'lucide-react'

type SearchInputProps = {
  value: string
  onChange: (value: string) => void
  light?: boolean
}

export function SearchInput({ value, onChange, light = false }: SearchInputProps) {
  return (
    <label className="relative block">
      <Search className={['pointer-events-none absolute left-4 top-1/2 -translate-y-1/2', light ? 'text-[#9a6514]' : 'text-[var(--gold)]'].join(' ')} size={18} />
      <input
        className={[
          'w-full rounded-full border py-4 pl-12 pr-5 text-sm outline-none transition',
          light
            ? 'border-[#1d2330]/12 bg-white/72 text-[#1d2330] placeholder:text-[#1d2330]/38 focus:border-[#9a6514]'
            : 'border-[var(--line)] bg-[#071316]/72 text-[var(--ink)] backdrop-blur-xl placeholder:text-[rgba(246,241,231,0.42)] focus:border-[var(--gold)]',
        ].join(' ')}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="按标题搜索记录"
      />
    </label>
  )
}
