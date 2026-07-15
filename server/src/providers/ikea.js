// Live IKEA search — uses the same public search API that powers ikea.com.
// No API key required. Returns real, current products.

import { parseIkeaMeasure, detectMaterials, detectColors, detectStyles } from '../enrich.js';

const BASE = 'https://sik.search.blue.cdtapps.com/us/en/search-result-page';

async function query(q, size) {
  const url = `${BASE}?c=sr&v=20240110&types=PRODUCT&q=${encodeURIComponent(q)}&size=${size}`;
  const res = await fetch(url, {
    headers: { 'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)' },
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) throw new Error(`IKEA API ${res.status}`);
  const data = await res.json();
  return data?.searchResultPage?.products?.main?.items ?? [];
}

function normalize(item) {
  const p = item.product;
  if (!p) return null;
  const variant = p.gprDescription?.variants?.[0];
  const price =
    p.salesPrice?.numeral ?? variant?.salesPrice?.numeral ?? null;
  if (price == null) return null;
  const altText = p.allProductImage?.find((i) => i.type === 'MAIN_PRODUCT_IMAGE')?.altText ?? '';
  const title = `${p.name} ${p.typeName ?? ''}`.trim();
  const description = [p.typeName, altText].filter(Boolean).join('. ');
  const dims = parseIkeaMeasure(p.itemMeasureReferenceText);
  const text = `${title} ${p.pipUrl ?? ''} ${description}`;
  return {
    id: `ikea-${p.id}`,
    source: 'IKEA API',
    retailer: 'IKEA',
    name: title,
    description,
    price,
    currency: 'USD',
    url: p.pipUrl,
    image: p.mainImageUrl,
    contextImage: p.allProductImage?.find((i) => i.type === 'CONTEXT_PRODUCT_IMAGE')?.url ?? null,
    rating: p.ratingValue ?? variant?.ratingValue ?? null,
    ratingCount: p.ratingCount ?? variant?.ratingCount ?? null,
    dims,
    dimsSource: dims ? 'retailer specification' : null,
    materials: detectMaterials(text),
    colors: detectColors(text),
    styles: detectStyles(text),
  };
}

export async function searchIkea({ fullQuery, baseQuery, size = 40 }) {
  let items = await query(fullQuery, size);
  // Style/adjective-heavy queries can over-narrow IKEA's engine — fall back to the base category.
  if (items.length < 5 && baseQuery && baseQuery !== fullQuery) {
    const fallback = await query(baseQuery, size);
    const seen = new Set(items.map((i) => i.product?.id));
    items = items.concat(fallback.filter((i) => !seen.has(i.product?.id)));
  }
  return items.map(normalize).filter(Boolean);
}
