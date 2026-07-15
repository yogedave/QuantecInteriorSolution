import type { Filters, Product } from './types'

export interface FilterOutcome {
  matches: Product[]
  unverified: Product[] // passes all filters whose data exists, but is missing data for an active filter
}

function num(s: string): number | null {
  const n = parseFloat(s)
  return isNaN(n) ? null : n
}

function widthOverlaps(p: Product, min: number | null, max: number | null): boolean | null {
  const w = p.dims?.w
  if (w == null) return null // unknown
  const wHigh = p.dims?.wMax ?? w
  if (min != null && wHigh < min) return false
  if (max != null && w > max) return false
  return true
}

function intersects(have: string[], want: string[]): boolean | null {
  if (!want.length) return true
  if (!have.length) return null // unknown
  return want.some((w) => have.includes(w))
}

export function applyFilters(products: Product[], f: Filters): FilterOutcome {
  const priceMin = num(f.priceMin)
  const priceMax = num(f.priceMax)
  const widthMin = num(f.widthMin)
  const widthMax = num(f.widthMax)
  const widthActive = widthMin != null || widthMax != null

  const matches: Product[] = []
  const unverified: Product[] = []

  for (const p of products) {
    if (priceMin != null && p.price < priceMin) continue
    if (priceMax != null && p.price > priceMax) continue

    let unknown = false

    if (widthActive) {
      const ok = widthOverlaps(p, widthMin, widthMax)
      if (ok === false) continue
      if (ok === null) unknown = true
    }

    const matOk = intersects(p.materials, f.materials)
    if (matOk === false) continue
    if (matOk === null) unknown = true

    const colOk = intersects(p.colors, f.colors)
    if (colOk === false) continue
    if (colOk === null) unknown = true

    ;(unknown ? unverified : matches).push(p)
  }

  return { matches, unverified }
}

export type SortMode = 'relevance' | 'price-asc' | 'price-desc'

export function sortProducts(products: Product[], f: Filters, mode: SortMode): Product[] {
  const styleScore = (p: Product) =>
    f.styles.filter((s) => p.styles.includes(s)).length
  return [...products].sort((a, b) => {
    if (mode === 'price-asc') return a.price - b.price
    if (mode === 'price-desc') return b.price - a.price
    const s = styleScore(b) - styleScore(a)
    if (s !== 0) return s
    const d = (b.dims ? 1 : 0) - (a.dims ? 1 : 0)
    if (d !== 0) return d
    return a.price - b.price
  })
}
