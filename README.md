# Wesley's Playground — live product sourcing for design professionals

Demo app: parameter-driven furniture/decor search that fetches **real products live
from the internet** — real prices, images, dimensions, and links to actual retailer
product pages. No stored or dummy data.

## Architecture

```
client/  Vite + React (TypeScript) — faceted search UI, product cards,
         detail modal, shortlist → printable FF&E spec sheet
server/  Node + Express — live search providers, attribute enrichment, query cache
```

Live data providers (`server/src/providers/`):

| Provider | Source | Key needed |
|---|---|---|
| `ikea.js` | IKEA's public search API (same one ikea.com uses) | none |
| `serpapi.js` | Google Shopping via SerpApi → Wayfair, West Elm, Crate & Barrel, … | `SERPAPI_KEY` (free tier: 250 searches) |

Enrichment (`server/src/enrich.js` + `llm.js`): parses exact dimensions (inches),
materials, colors, and styles from listing data. With `ANTHROPIC_API_KEY` or
`GEMINI_API_KEY` set, an LLM extracts attributes the deterministic parser misses.
Every spec is tagged with its provenance — `✓ retailer specification` vs
`≈ extracted` — and the UI never presents a guessed number as verified.

Cache (`server/data/cache/`): each query's live results are cached for 12h, so
repeated searches are instant. New search terms always trigger a live fetch.

## Run it

```bash
cd server && npm install && cp .env.example .env   # add keys if you have them
npm start                                           # API on :4000

cd ../client && npm install
npm run dev                                         # UI on :5173
```

Open http://localhost:5173.

## Demo runbook (client presentation)

1. **Prepared search** — Dining tables · material: oak · width 55–80 · max $1,000
   → search. Point out: exact dimensions on every card, green ✓ = retailer spec.
2. **Live proof** — ask the client for any search ("linen curtains", "walnut
   sideboard"). New terms fetch live; the meta line shows "fetched live in X s".
3. **Drill in** — open a card: full specs, provenance, "View at IKEA ↗" opens the
   real product page.
4. **Spec sheet** — pin a few items (+), click "Spec sheet", set the project name,
   Print / save PDF. Hand over an FF&E-style selection sheet.
5. **Pitch the full build** — this is Phase 1 of the approved hybrid architecture:
   affiliate catalog feeds (premium/trade brands) as the permanent index +
   natural-language and image search on top.

### Night-before checklist

- [ ] `SERPAPI_KEY` in `server/.env` (serpapi.com — free, no card) → header badge
      flips to "Google Shopping live", searches return cross-retailer results.
- [ ] Optional: `ANTHROPIC_API_KEY` or `GEMINI_API_KEY` → badge shows the model,
      dimensions get extracted from cross-retailer listings too.
- [ ] Restart the API after editing `.env` (`Ctrl-C`, `npm start`).
- [ ] Rehearse the searches you plan to show once — they'll be cached and instant
      during the demo, while ad-hoc client searches still go live.
- [ ] Test print on the machine/printer you'll use (Cmd-P from the spec sheet).
```
