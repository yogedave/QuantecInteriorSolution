# Wesley's Playground — Product Sourcing Prototype

A search and review workspace for interior product selection. A React interface builds a product query from category, style, material, color and keywords. A Node/Express service fetches retailer listings, extracts attributes, and returns results with source and dimension provenance. Reviewers can filter results, keep a browser-local shortlist and print a selection sheet.

This repository shows a product-search workflow and its engineering decisions. It is a local prototype, not a hosted catalog, purchasing platform or independently verified specification service.

## What is implemented

| Area | Implementation |
| --- | --- |
| Search | IKEA results through a public search endpoint; optional Google Shopping results through SerpApi when `SERPAPI_KEY` is provided. |
| Enrichment | Rule-based parsing of materials, colors, styles and dimensions. Optional Claude or Gemini extraction for listings without dimensions when an API key is provided. |
| Review | Price, width, material and color filters. Results missing a requested attribute appear as **possible matches**, rather than being silently treated as matches. |
| Selection | Product cards, details with retailer links, a shortlist stored in browser local storage, and a printable FF&E-style sheet. |
| Caching | Search results are cached locally by query and source selection for 12 hours; the UI identifies cached responses. |

The `client/` directory contains the Vite/React/TypeScript UI; `server/` contains the Express API, providers, parsing and cache. See `server/src/index.js` for `/api/status` and `/api/search`, `server/src/enrich.js` for deterministic extraction, `server/src/llm.js` for optional LLM enrichment, and `client/src/filtering.ts` for the known/unknown filter distinction.

## Run locally

Use Node.js and npm. Open two terminals at the repository root:

```bash
cd server
npm ci
cp .env.example .env  # optional keys; leave blank for IKEA-only search
npm start
```

```bash
cd client
npm ci
npm run dev
```

Open `http://localhost:5173`. Select **IKEA**, enter a category such as dining tables, and search. The API runs at `http://localhost:4000`, with the Vite development server proxying `/api` requests. A local check on 4 December 2026 built the client and returned 40 IKEA listings for “oak dining table”; this is one observed run, not a guarantee of future availability or result quality.

To enable the other paths, add your own `SERPAPI_KEY`, `ANTHROPIC_API_KEY` or `GEMINI_API_KEY` to the ignored `server/.env`. These can use third-party services and quotas. They are optional and were not required for the IKEA-only check. Do not commit real keys or private search data.

## Design choices and limits

- Dimension labels distinguish IKEA's supplied measurement field (`retailer specification`) from values parsed or extracted from listing text (`≈`, requiring verification). The label describes the source of the value; it is not a guarantee of correctness. The printed sheet flags extracted dimensions for review.
- Search results and prices depend on third-party endpoints. The IKEA endpoint is not a documented integration contract here and may change. The app uses US search and displays USD. Product availability, dimensions and prices should be confirmed at the retailer before making a decision.
- Optional LLM enrichment operates on listing titles and descriptions and may fail or return incomplete information; deterministic parsing remains the fallback. This repository does not measure extraction accuracy.
- The cache and shortlist are local. There is no account system, collaboration, persistent project database or production deployment in this source.
- A future indexed catalog or natural-language/image search is outside the implemented scope.
