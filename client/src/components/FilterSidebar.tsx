import type { Filters } from '../types'
import {
  CATEGORIES,
  COLOR_OPTIONS,
  MATERIAL_OPTIONS,
  STYLE_OPTIONS,
} from '../types'

interface Props {
  filters: Filters
  onChange: (f: Filters) => void
  onSearch: () => void
  searching: boolean
  googleEnabled: boolean
}

const SOURCE_OPTIONS = [
  { id: 'ikea', label: 'IKEA direct' },
  { id: 'google', label: 'Google Shopping' },
]

function ChipGroup({
  label,
  options,
  selected,
  onToggle,
}: {
  label: string
  options: string[]
  selected: string[]
  onToggle: (v: string) => void
}) {
  return (
    <div className="filter-group">
      <div className="filter-label">{label}</div>
      <div className="chips">
        {options.map((o) => (
          <button
            key={o}
            className={`chip ${selected.includes(o) ? 'chip-on' : ''}`}
            onClick={() => onToggle(o)}
          >
            {o}
          </button>
        ))}
      </div>
    </div>
  )
}

export function FilterSidebar({ filters, onChange, onSearch, searching, googleEnabled }: Props) {
  const set = (patch: Partial<Filters>) => onChange({ ...filters, ...patch })
  const toggle = (key: 'styles' | 'materials' | 'colors') => (v: string) => {
    const cur = filters[key]
    set({ [key]: cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v] })
  }
  const toggleSource = (id: string) => {
    const cur = filters.sources
    const next = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]
    if (next.length === 0) return // at least one source stays selected
    set({ sources: next })
  }

  return (
    <aside className="sidebar">
      <div className="filter-group">
        <div className="filter-label">Sources</div>
        <div className="chips">
          {SOURCE_OPTIONS.map((s) => {
            const off = s.id === 'google' && !googleEnabled
            return (
              <button
                key={s.id}
                className={`chip ${filters.sources.includes(s.id) && !off ? 'chip-on' : ''}`}
                disabled={off}
                title={off ? 'Add SERPAPI_KEY in server/.env to enable' : undefined}
                onClick={() => toggleSource(s.id)}
              >
                {s.label}{off ? ' (off)' : ''}
              </button>
            )
          })}
        </div>
      </div>

      <div className="filter-group">
        <div className="filter-label">Category</div>
        <div className="chips">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              className={`chip ${filters.category === c ? 'chip-on' : ''}`}
              onClick={() => set({ category: c })}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      <div className="filter-group">
        <div className="filter-label">Keywords</div>
        <input
          className="text-input"
          placeholder="e.g. extendable, round, seats 8…"
          value={filters.keywords}
          onChange={(e) => set({ keywords: e.target.value })}
          onKeyDown={(e) => e.key === 'Enter' && onSearch()}
        />
      </div>

      <ChipGroup label="Style" options={STYLE_OPTIONS} selected={filters.styles} onToggle={toggle('styles')} />
      <ChipGroup label="Material" options={MATERIAL_OPTIONS} selected={filters.materials} onToggle={toggle('materials')} />
      <ChipGroup label="Color" options={COLOR_OPTIONS} selected={filters.colors} onToggle={toggle('colors')} />

      <div className="filter-group">
        <div className="filter-label">Price (USD)</div>
        <div className="range-row">
          <input className="num-input" placeholder="Min" inputMode="numeric" value={filters.priceMin} onChange={(e) => set({ priceMin: e.target.value })} />
          <span className="range-dash">–</span>
          <input className="num-input" placeholder="Max" inputMode="numeric" value={filters.priceMax} onChange={(e) => set({ priceMax: e.target.value })} />
        </div>
      </div>

      <div className="filter-group">
        <div className="filter-label">Width (inches)</div>
        <div className="range-row">
          <input className="num-input" placeholder="Min" inputMode="numeric" value={filters.widthMin} onChange={(e) => set({ widthMin: e.target.value })} />
          <span className="range-dash">–</span>
          <input className="num-input" placeholder="Max" inputMode="numeric" value={filters.widthMax} onChange={(e) => set({ widthMax: e.target.value })} />
        </div>
      </div>

      <button className="search-btn" onClick={onSearch} disabled={searching}>
        {searching ? 'Searching the web…' : 'Search'}
      </button>
      <p className="microcopy">
        Every new search fetches live product data from the internet. Price and
        width also refine results instantly without a new fetch.
      </p>
    </aside>
  )
}
