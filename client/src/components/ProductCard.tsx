import type { Product } from '../types'

export function formatDims(p: Product): string | null {
  const d = p.dims
  if (!d || d.w == null) return d?.raw ?? null
  const w = d.wMax ? `${d.w}–${d.wMax}` : `${d.w}`
  const parts = [`${w}w`]
  if (d.d != null) parts.push(`${d.d}d`)
  if (d.h != null) parts.push(`${d.h}h`)
  return `${parts.join(' × ')} in`
}

export function dimsVerified(p: Product): boolean {
  return p.dimsSource === 'retailer specification'
}

interface Props {
  product: Product
  pinned: boolean
  onPin: () => void
  onOpen: () => void
}

export function ProductCard({ product: p, pinned, onPin, onOpen }: Props) {
  const dims = formatDims(p)
  return (
    <article className="card" onClick={onOpen}>
      <div className="card-img-wrap">
        <img src={p.image} alt={p.name} loading="lazy" />
        <span className="retailer-badge">{p.retailer}</span>
        <button
          className={`pin-btn ${pinned ? 'pin-on' : ''}`}
          title={pinned ? 'Remove from shortlist' : 'Add to shortlist'}
          onClick={(e) => {
            e.stopPropagation()
            onPin()
          }}
        >
          {pinned ? '✓' : '+'}
        </button>
      </div>
      <div className="card-body">
        <div className="card-name">{p.name}</div>
        <div className="card-price-row">
          <span className="card-price">
            ${p.price.toLocaleString(undefined, { maximumFractionDigits: 2 })}
          </span>
          {p.rating != null && (
            <span className="card-rating">
              ★ {p.rating}{p.ratingCount ? ` (${p.ratingCount})` : ''}
            </span>
          )}
        </div>
        {dims ? (
          <div className={`card-dims ${dimsVerified(p) ? 'dims-verified' : 'dims-extracted'}`}>
            {dimsVerified(p) ? '✓ ' : '≈ '}{dims}
          </div>
        ) : (
          <div className="card-dims dims-missing">dimensions on product page</div>
        )}
        {(p.materials.length > 0 || p.styles.length > 0) && (
          <div className="card-tags">
            {[...p.styles.slice(0, 2), ...p.materials.slice(0, 3)].map((t) => (
              <span key={t} className="tag">{t}</span>
            ))}
          </div>
        )}
      </div>
    </article>
  )
}
