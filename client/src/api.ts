import type { ApiStatus, Filters, SearchResponse } from './types'
import { CATEGORY_QUERY } from './types'

export function buildQuery(f: Filters): { q: string; base: string } {
  const base = CATEGORY_QUERY[f.category] ?? f.category.toLowerCase()
  const parts = [
    f.styles[0],
    f.materials[0],
    f.colors[0],
    f.keywords.trim(),
    base,
  ].filter(Boolean)
  return { q: parts.join(' '), base }
}

export async function search(f: Filters, fresh = false): Promise<SearchResponse> {
  const { q, base } = buildQuery(f)
  const params = new URLSearchParams({ q, base, sources: f.sources.join(',') })
  if (fresh) params.set('fresh', '1')
  const res = await fetch(`/api/search?${params}`)
  if (!res.ok) {
    const body = await res.json().catch(() => null)
    throw new Error(body?.errors?.join('; ') ?? `Search failed (${res.status})`)
  }
  return res.json()
}

export async function getStatus(): Promise<ApiStatus> {
  const res = await fetch('/api/status')
  if (!res.ok) throw new Error('API offline')
  return res.json()
}
