import { useState } from 'react'
import type { Product } from '../types'
import { dimsVerified, formatDims } from './ProductCard'

interface Props {
  items: Product[]
  onRemove: (id: string) => void
  onClose: () => void
}

export function SpecSheet({ items, onRemove, onClose }: Props) {
  const [project, setProject] = useState('Residence — FF&E Selections')
  const [preparedBy, setPreparedBy] = useState('')
  const today = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
  const total = items.reduce((s, p) => s + p.price, 0)

  return (
    <div className="sheet-overlay">
      <div className="sheet-toolbar no-print">
        <button className="btn-secondary" onClick={onClose}>← Back to search</button>
        <button className="btn-primary" onClick={() => window.print()}>Print / save PDF</button>
      </div>

      <div className="sheet">
        <header className="sheet-header">
          <div>
            <input
              className="sheet-title-input"
              value={project}
              onChange={(e) => setProject(e.target.value)}
            />
            <div className="sheet-sub">
              <span>{today}</span>
              <span> · </span>
              <input
                className="sheet-by-input"
                placeholder="Prepared by…"
                value={preparedBy}
                onChange={(e) => setPreparedBy(e.target.value)}
              />
            </div>
          </div>
          <div className="sheet-brand">Wesley's Playground</div>
        </header>

        <table className="sheet-table">
          <thead>
            <tr>
              <th></th>
              <th>Item</th>
              <th>Source</th>
              <th>Dimensions</th>
              <th>Materials</th>
              <th className="num">Price</th>
              <th className="no-print"></th>
            </tr>
          </thead>
          <tbody>
            {items.map((p, i) => (
              <tr key={p.id}>
                <td className="sheet-img-cell">
                  <div className="sheet-idx">{String(i + 1).padStart(2, '0')}</div>
                  <img src={p.image} alt={p.name} />
                </td>
                <td>
                  <div className="sheet-item-name">{p.name}</div>
                  <a className="sheet-link" href={p.url} target="_blank" rel="noreferrer">
                    {p.url.replace(/^https?:\/\/(www\.)?/, '').slice(0, 60)}…
                  </a>
                </td>
                <td>{p.retailer}</td>
                <td>
                  {formatDims(p) ?? '—'}
                  {p.dims && !dimsVerified(p) && <span className="sheet-flag"> (verify)</span>}
                </td>
                <td>{p.materials.join(', ') || '—'}</td>
                <td className="num">${p.price.toLocaleString(undefined, { maximumFractionDigits: 2 })}</td>
                <td className="no-print">
                  <button className="sheet-remove" onClick={() => onRemove(p.id)}>remove</button>
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td colSpan={5} className="sheet-total-label">Estimated total ({items.length} items)</td>
              <td className="num sheet-total">${total.toLocaleString(undefined, { maximumFractionDigits: 2 })}</td>
              <td className="no-print"></td>
            </tr>
          </tfoot>
        </table>

        <footer className="sheet-footer">
          Prices and availability captured live at time of search · dimensions marked
          “verify” were AI-extracted from listing text and should be confirmed on the
          product page before specification.
        </footer>
      </div>
    </div>
  )
}
