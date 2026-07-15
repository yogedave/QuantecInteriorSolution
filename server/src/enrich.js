// Attribute extraction from real product data (deterministic layer).
// The optional LLM layer in llm.js augments this when an API key is present.

const MATERIALS = [
  'oak', 'ash', 'walnut', 'birch', 'beech', 'pine', 'acacia', 'bamboo', 'teak',
  'mango wood', 'rattan', 'cane', 'wicker', 'jute', 'marble', 'travertine',
  'glass', 'steel', 'chrome', 'brass', 'iron', 'aluminum', 'metal', 'leather',
  'velvet', 'boucle', 'bouclé', 'linen', 'cotton', 'wool', 'polyester',
  'ceramic', 'concrete', 'plastic', 'veneer', 'engineered wood', 'mdf',
];

const COLORS = [
  'off-white', 'white', 'ivory', 'cream', 'beige', 'natural', 'black',
  'charcoal', 'gray', 'grey', 'brown', 'tan', 'navy', 'blue', 'sage', 'olive',
  'green', 'terracotta', 'rust', 'red', 'orange', 'mustard', 'yellow',
  'blush', 'pink', 'purple', 'gold', 'brass', 'silver', 'clear',
];

const STYLE_HINTS = {
  'mid-century': ['mid-century', 'midcentury', 'mid century', 'mcm', 'eames', 'tapered leg'],
  scandinavian: ['scandinavian', 'scandi', 'nordic', 'danish'],
  industrial: ['industrial', 'pipe', 'reclaimed', 'factory'],
  farmhouse: ['farmhouse', 'rustic', 'distressed', 'antique stain', 'country'],
  traditional: ['traditional', 'classic', 'turned leg', 'tufted'],
  bohemian: ['boho', 'bohemian', 'woven', 'macrame'],
  minimalist: ['minimalist', 'minimal', 'sleek'],
  modern: ['modern', 'contemporary'],
};

function findAll(text, vocab) {
  const t = text.toLowerCase();
  const found = [];
  for (const word of vocab) {
    if (t.includes(word)) found.push(word === 'grey' ? 'gray' : word);
  }
  return [...new Set(found)];
}

export function detectMaterials(text) {
  return findAll(text, MATERIALS);
}

export function detectColors(text) {
  return findAll(text, COLORS);
}

export function detectStyles(text) {
  const t = text.toLowerCase();
  const styles = [];
  for (const [style, hints] of Object.entries(STYLE_HINTS)) {
    if (hints.some((h) => t.includes(h))) styles.push(style);
  }
  return styles;
}

// Convert mixed fractions in a string to decimals: "55 1/8/77 1/8" -> "55.125/77.125"
function fractionsToDecimals(s) {
  return s
    .replace(/(\d+)\s+(\d+)\/(\d+)/g, (_, a, b, c) => String(+a + +b / +c))
    .replace(/(?<![\d.])(\d+)\/(\d+)(?![\d/])/g, (m, b, c) =>
      +c <= 16 ? String(+b / +c) : m
    );
}

// Parse IKEA's itemMeasureReferenceText, e.g.
//   '86 5/8x39 3/8 "'            -> { w: 86.6, d: 39.4 }
//   '55 1/8/77 1/8x33 1/2 "'     -> { w: 55.1, wMax: 77.1, d: 33.5 } (extendable)
//   '40 1/2 "'                    -> { w: 40.5 } (round/diameter or height)
export function parseIkeaMeasure(raw) {
  if (!raw) return null;
  const cleaned = fractionsToDecimals(raw.replace(/["″]/g, '').trim());
  const parts = cleaned.split('x').map((p) => p.trim());
  const nums = parts.map((p) => p.split('/').map(Number).filter((n) => !isNaN(n)));
  if (!nums.length || !nums[0].length) return null;
  const round1 = (n) => Math.round(n * 10) / 10;
  const dims = { raw: raw.trim() };
  dims.w = round1(nums[0][0]);
  if (nums[0][1]) dims.wMax = round1(nums[0][1]);
  if (nums[1]?.[0]) dims.d = round1(nums[1][0]);
  if (nums[2]?.[0]) dims.h = round1(nums[2][0]);
  return dims;
}

// Extract dimensions from free-text titles (Google Shopping results), e.g.
//   'Poly & Bark Adelaide 67" Dining Table'          -> { w: 67 }
//   'Sofa 84"W x 36"D x 32"H'                        -> { w: 84, d: 36, h: 32 }
//   'Curtain Panel 52 x 96 inch'                     -> { w: 52, h: 96 }
//   'Tables 180cm'                                   -> { w: 70.9 }
export function parseDimsFromTitle(title) {
  if (!title) return null;
  const round1 = (n) => Math.round(n * 10) / 10;
  const dims = {};

  // Labeled pattern: 84"W / 36 in D / W: 84"
  const labeled = [...title.matchAll(/(\d+(?:\.\d+)?)\s*(?:"|″|''|\s?in(?:ch(?:es)?)?\.?\b)\s*([WwDdHhLl])\b/g)];
  for (const m of labeled) {
    const key = { w: 'w', l: 'w', d: 'd', h: 'h' }[m[2].toLowerCase()];
    if (key && !dims[key]) dims[key] = round1(+m[1]);
  }
  if (Object.keys(dims).length) return { ...dims, raw: title.match(/[\d"″x×\s.]*[WwDdHh][^,]*/)?.[0]?.trim() };

  // Triple/double: 84 x 36 x 32 (in|") or 52x96
  const multi = title.match(/(\d+(?:\.\d+)?)\s*[x×]\s*(\d+(?:\.\d+)?)(?:\s*[x×]\s*(\d+(?:\.\d+)?))?\s*(?:"|″|in(?:ch(?:es)?)?\b|cm\b)?/i);
  if (multi) {
    const isCm = /cm/i.test(multi[0]);
    const f = (n) => round1(isCm ? n / 2.54 : n);
    const out = { w: f(+multi[1]), d: f(+multi[2]), raw: multi[0].trim() };
    if (multi[3]) { out.h = f(+multi[3]); }
    // Sanity: plausible furniture sizes only
    if (out.w >= 5 && out.w <= 200) return out;
  }

  // Single: 67" or 180cm or 67 inch
  const single = title.match(/(\d+(?:\.\d+)?)\s*(?:"|″|in(?:ch(?:es)?)?\b|cm\b)/i);
  if (single) {
    const isCm = /cm/i.test(single[0]);
    const w = round1(isCm ? +single[1] / 2.54 : +single[1]);
    if (w >= 5 && w <= 200) return { w, raw: single[0].trim() };
  }
  return null;
}

// Full enrichment pass over a normalized product.
export function enrichProduct(p) {
  const text = [p.name, p.description].filter(Boolean).join(' ');
  p.materials = p.materials?.length ? p.materials : detectMaterials(text);
  p.colors = p.colors?.length ? p.colors : detectColors(text);
  p.styles = p.styles?.length ? p.styles : detectStyles(text);
  if (!p.dims) {
    const dims = parseDimsFromTitle(text);
    if (dims) {
      p.dims = dims;
      p.dimsSource = 'extracted from listing';
    }
  }
  return p;
}
