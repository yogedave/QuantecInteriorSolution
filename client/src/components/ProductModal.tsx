import type { Product } from '../types'
import { dimsVerified, formatDims } from './ProductCard'

interface Props {
  product: Product
  pinned: boolean
  onPin: () => void
  onClose: () => void
}

function AttrRow({ label, value }: { label: string; value: string | null }) {
  if (!value) return null
  return (
    <div className="attr-row">
      <span className="attr-label">{label}</span>
      <span className="attr-value">{value}</span>
    </div>
  )
}

export function ProductModal({ product: p, pinned, onPin, onClose }: Props) {
  const dims = formatDims(p)
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose}>×</button>
        <div className="modal-grid">
          <div className="modal-imgs">
            <img className="modal-img" src={p.contextImage ?? p.image} alt={p.name} />
            {p.contextImage && (
              <img className="modal-img-sm" src={p.image} alt={`${p.name} product shot`} />
            )}
          </div>
          <div className="modal-info">
            <div className="modal-retailer">{p.retailer} · via {p.source}</div>
            <h2 className="modal-name">{p.name}</h2>
            <div className="modal-price">
              ${p.price.toLocaleString(undefined, { maximumFractionDigits: 2 })}
            </div>
            {p.rating != null && (
              <div className="modal-rating">★ {p.rating} {p.ratingCount ? `· ${p.ratingCount} reviews` : ''}</div>
            )}
            <div className="modal-attrs">
              <AttrRow label="Dimensions" value={dims} />
              {dims && (
                <AttrRow
                  label="Spec source"
                  value={dimsVerified(p) ? '✓ retailer specification' : `≈ ${p.dimsSource ?? 'unverified'} — confirm on product page`}
                />
              )}
              <AttrRow label="Materials" value={p.materials.join(', ') || null} />
              <AttrRow label="Colors" value={p.colors.join(', ') || null} />
              <AttrRow label="Style" value={p.styles.join(', ') || null} />
              <AttrRow label="Delivery" value={p.delivery ?? null} />
              {p.description && <AttrRow label="Listing" value={p.description} />}
            </div>
            <div className="modal-actions">
              <a className="btn-primary" href={p.url} target="_blank" rel="noreferrer">
                View at {p.retailer} ↗
              </a>
              <button className="btn-secondary" onClick={onPin}>
                {pinned ? '✓ On shortlist' : '+ Shortlist'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
