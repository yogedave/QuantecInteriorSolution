// Live Google Shopping via SerpApi — cross-retailer results (Wayfair, West Elm,
// Crate & Barrel, Article, ...). Requires SERPAPI_KEY in .env (free tier: 250 searches).

export function serpApiEnabled() {
  return Boolean(process.env.SERPAPI_KEY);
}

export async function searchGoogleShopping({ fullQuery, size = 40 }) {
  if (!serpApiEnabled()) return [];
  const params = new URLSearchParams({
    engine: 'google_shopping',
    q: fullQuery,
    gl: 'us',
    hl: 'en',
    num: String(size),
    api_key: process.env.SERPAPI_KEY,
  });
  const res = await fetch(`https://serpapi.com/search.json?${params}`, {
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`SerpApi ${res.status}`);
  const data = await res.json();
  const results = data.shopping_results ?? [];
  return results
    .map((r) => {
      const price = r.extracted_price ?? null;
      if (price == null || !r.title) return null;
      return {
        id: `gs-${r.position}-${(r.product_id ?? r.title).toString().slice(0, 24)}`,
        source: 'Google Shopping',
        retailer: r.source ?? 'Web',
        name: r.title,
        description: r.snippet ?? '',
        price,
        currency: 'USD',
        url: r.product_link ?? r.link,
        image: r.thumbnail,
        contextImage: null,
        rating: r.rating ?? null,
        ratingCount: r.reviews ?? null,
        dims: null, // filled by the enrichment layer when extractable
        dimsSource: null,
        materials: [],
        colors: [],
        styles: [],
        delivery: r.delivery ?? null,
      };
    })
    .filter(Boolean);
}
