// Optional LLM enrichment layer. Uses whichever key is present:
//   ANTHROPIC_API_KEY -> Claude Haiku 4.5
//   GEMINI_API_KEY    -> Gemini 2.5 Flash
// Extracts structured attributes from real listing titles/descriptions.
// Fails open: on any error the deterministic enrichment stands.

const SYSTEM = `You extract structured attributes from furniture/decor product listings.
For each listing, return ONLY what the text supports — never guess dimensions.
Return a JSON array; item i corresponds to listing i:
[{"materials":["oak"],"colors":["natural"],"styles":["mid-century"],"dims":{"w":67,"d":38,"h":29}|null}]
"dims" values are inches (convert cm). Omit or null anything not stated. No prose.`;

function buildPrompt(products) {
  const lines = products.map(
    (p, i) => `${i}. ${p.name}${p.description ? ` — ${p.description}` : ''}`
  );
  return `Listings:\n${lines.join('\n')}\n\nReturn the JSON array now.`;
}

async function callAnthropic(prompt) {
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'x-api-key': process.env.ANTHROPIC_API_KEY,
      'anthropic-version': '2023-06-01',
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      model: 'claude-haiku-4-5',
      max_tokens: 4000,
      system: SYSTEM,
      messages: [{ role: 'user', content: prompt }],
    }),
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) throw new Error(`Anthropic ${res.status}`);
  const data = await res.json();
  return data.content?.[0]?.text ?? '';
}

async function callGemini(prompt) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: SYSTEM }] },
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { responseMimeType: 'application/json' },
    }),
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) throw new Error(`Gemini ${res.status}`);
  const data = await res.json();
  return data.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
}

export function llmEnabled() {
  return Boolean(process.env.ANTHROPIC_API_KEY || process.env.GEMINI_API_KEY);
}

export function llmName() {
  if (process.env.ANTHROPIC_API_KEY) return 'Claude Haiku 4.5';
  if (process.env.GEMINI_API_KEY) return 'Gemini 2.5 Flash';
  return null;
}

export async function llmEnrich(products) {
  if (!llmEnabled() || !products.length) return products;
  try {
    const prompt = buildPrompt(products);
    const text = process.env.ANTHROPIC_API_KEY
      ? await callAnthropic(prompt)
      : await callGemini(prompt);
    const jsonText = text.slice(text.indexOf('['), text.lastIndexOf(']') + 1);
    const parsed = JSON.parse(jsonText);
    if (!Array.isArray(parsed)) return products;
    parsed.forEach((attrs, i) => {
      const p = products[i];
      if (!p || !attrs) return;
      if (attrs.materials?.length) p.materials = [...new Set([...p.materials, ...attrs.materials.map(String)])];
      if (attrs.colors?.length) p.colors = [...new Set([...p.colors, ...attrs.colors.map(String)])];
      if (attrs.styles?.length) p.styles = [...new Set([...p.styles, ...attrs.styles.map(String)])];
      if (!p.dims && attrs.dims && typeof attrs.dims.w === 'number') {
        p.dims = attrs.dims;
        p.dimsSource = `extracted by ${llmName()}`;
      }
    });
    return products;
  } catch (err) {
    console.warn('LLM enrichment skipped:', err.message);
    return products;
  }
}
