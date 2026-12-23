import { Search } from 'lucide-react'

type SearchInputProps = { value: string; onChange: (value: string) => void }
export function SearchInput({ value, onChange }: SearchInputProps) {
  return <label className="notes-search-input"><Search size={18} aria-hidden="true" /><input value={value} onChange={(event) => onChange(event.target.value)} placeholder="搜索标题或正文" aria-label="搜索记录" type="search" /></label>
}
