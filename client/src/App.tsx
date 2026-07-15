import { useEffect, useMemo, useState } from 'react'
import { getStatus, search } from './api'
import { applyFilters, sortProducts, type SortMode } from './filtering'
import type { ApiStatus, Filters, Product, SearchResponse } from './types'
import { FilterSidebar } from './components/FilterSidebar'
import { ProductCard } from './components/ProductCard'
import { ProductModal } from './components/ProductModal'
import { SpecSheet } from './components/SpecSheet'

const INITIAL_FILTERS: Filters = {
  sources: ['ikea', 'google'],
  category: 'Dining tables',
  keywords: '',
  styles: [],
  materials: [],
  colors: [],
  priceMin: '',
  priceMax: '',
  widthMin: '',
  widthMax: '',
}

function loadShortlist(): Product[] {
  try {
    return JSON.parse(localStorage.getItem('specsource-shortlist') ?? '[]')
  } catch {
    return []
  }
}

export default function App() {
  const [filters, setFilters] = useState<Filters>(INITIAL_FILTERS)
  const [response, setResponse] = useState<SearchResponse | null>(null)
  const [searching, setSearching] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [status, setStatus] = useState<ApiStatus | null>(null)
  const [sort, setSort] = useState<SortMode>('relevance')
  const [openProduct, setOpenProduct] = useState<Product | null>(null)
  const [shortlist, setShortlist] = useState<Product[]>(loadShortlist)
  const [sheetOpen, setSheetOpen] = useState(false)

  useEffect(() => {
    getStatus().then(setStatus).catch(() => setStatus(null))
  }, [])

  useEffect(() => {
    localStorage.setItem('specsource-shortlist', JSON.stringify(shortlist))
  }, [shortlist])

  const runSearch = async () => {
    setSearching(true)
    setError(null)
    try {
      setResponse(await search(filters))
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setSearching(false)
    }
  }

  const { matches, unverified } = useMemo(
    () =>
      response
        ? applyFilters(response.results, filters)
        : { matches: [], unverified: [] },
    [response, filters]
  )
  const sortedMatches = useMemo(() => sortProducts(matches, filters, sort), [matches, filters, sort])
  const sortedUnverified = useMemo(() => sortProducts(unverified, filters, sort), [unverified, filters, sort])

  const pinnedIds = useMemo(() => new Set(shortlist.map((p) => p.id)), [shortlist])
  const togglePin = (p: Product) =>
    setShortlist((cur) =>
      cur.some((x) => x.id === p.id) ? cur.filter((x) => x.id !== p.id) : [...cur, p]
    )

  if (sheetOpen) {
    return (
      <SpecSheet
        items={shortlist}
        onRemove={(id) => setShortlist((cur) => cur.filter((x) => x.id !== id))}
        onClose={() => setSheetOpen(false)}
      />
    )
  }

  return (
    <div className="app">
      <header className="topbar">
        <div className="wordmark">
          Wesley's <em>Playground</em>
          <span className="wordmark-sub">product sourcing for design professionals</span>
        </div>
        <div className="topbar-right">
          {status && (
            <div className="source-badges">
              <span className="badge badge-live">● IKEA live</span>
              <span className={`badge ${status.providers.googleShopping.enabled ? 'badge-live' : 'badge-off'}`}>
                ● Google Shopping {status.providers.googleShopping.enabled ? 'live' : 'off'}
              </span>
              <span className={`badge ${status.llm.enabled ? 'badge-live' : 'badge-off'}`}>
                ● AI extraction {status.llm.enabled ? `(${status.llm.model})` : 'basic'}
              </span>
            </div>
          )}
          <button
            className="shortlist-btn"
            disabled={!shortlist.length}
            onClick={() => setSheetOpen(true)}
          >
            Spec sheet {shortlist.length ? `(${shortlist.length})` : ''}
          </button>
        </div>
      </header>

      <div className="layout">
        <FilterSidebar
          filters={filters}
          onChange={setFilters}
          onSearch={runSearch}
          searching={searching}
          googleEnabled={status?.providers.googleShopping.enabled ?? false}
        />

        <main className="results">
          {!response && !searching && !error && (
            <div className="empty-state">
              <h1>Search real products, live.</h1>
              <p>
                Pick a category and parameters on the left. Results are fetched from
                the internet the moment you search — real prices, real dimensions,
                links to the actual product pages.
              </p>
            </div>
          )}

          {error && <div className="error-banner">Search failed: {error}</div>}

          {searching && (
            <div className="loading-state">
              <div className="spinner" />
              Fetching live results from the web…
            </div>
          )}

          {response && !searching && (
            <>
              <div className="results-meta">
                <span>
                  <strong>{matches.length + unverified.length}</strong> results for “{response.query}”
                  {' · '}
                  {Object.entries(response.sources).map(([s, n]) => `${s}: ${n}`).join(' · ')}
                  {' · '}
                  {response.live
                    ? `fetched live in ${(response.tookMs / 1000).toFixed(1)}s`
                    : 'from cache (new terms trigger a live fetch)'}
                </span>
                <select className="sort-select" value={sort} onChange={(e) => setSort(e.target.value as SortMode)}>
                  <option value="relevance">Sort: relevance</option>
                  <option value="price-asc">Sort: price ↑</option>
                  <option value="price-desc">Sort: price ↓</option>
                </select>
              </div>

              <div className="grid">
                {sortedMatches.map((p) => (
                  <ProductCard
                    key={p.id}
                    product={p}
                    pinned={pinnedIds.has(p.id)}
                    onPin={() => togglePin(p)}
                    onOpen={() => setOpenProduct(p)}
                  />
                ))}
              </div>

              {sortedUnverified.length > 0 && (
                <>
                  <div className="section-divider">
                    Possible matches — a filtered attribute isn’t stated in the listing
                  </div>
                  <div className="grid">
                    {sortedUnverified.map((p) => (
                      <ProductCard
                        key={p.id}
                        product={p}
                        pinned={pinnedIds.has(p.id)}
                        onPin={() => togglePin(p)}
                        onOpen={() => setOpenProduct(p)}
                      />
                    ))}
                  </div>
                </>
              )}

              {matches.length + unverified.length === 0 && (
                <div className="empty-state">
                  <h1>No results pass the current filters.</h1>
                  <p>Loosen the price or width range, or run a new search with different terms.</p>
                </div>
              )}
            </>
          )}
        </main>
      </div>

      {openProduct && (
        <ProductModal
          product={openProduct}
          pinned={pinnedIds.has(openProduct.id)}
          onPin={() => togglePin(openProduct)}
          onClose={() => setOpenProduct(null)}
        />
      )}
    </div>
  )
}
