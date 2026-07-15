import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { searchIkea } from './providers/ikea.js';
import { searchGoogleShopping, serpApiEnabled } from './providers/serpapi.js';
import { enrichProduct } from './enrich.js';
import { llmEnrich, llmEnabled, llmName } from './llm.js';
import { cacheGet, cacheSet } from './cache.js';

const app = express();
app.use(cors());
app.use(express.json());

app.get('/api/status', (_req, res) => {
  res.json({
    providers: {
      ikea: { enabled: true, live: true },
      googleShopping: { enabled: serpApiEnabled(), live: serpApiEnabled() },
    },
    llm: { enabled: llmEnabled(), model: llmName() },
  });
});

// GET /api/search?q=oak dining table&base=dining table&sources=ikea,google&fresh=1
app.get('/api/search', async (req, res) => {
  const fullQuery = String(req.query.q ?? '').trim();
  const baseQuery = String(req.query.base ?? '').trim() || fullQuery;
  const forceFresh = req.query.fresh === '1';
  if (!fullQuery) return res.status(400).json({ error: 'q is required' });

  const sources = String(req.query.sources ?? 'ikea,google');
  const wantIkea = sources.includes('ikea');
  const wantGoogle = sources.includes('google');
  if (!wantIkea && !wantGoogle) {
    return res.status(400).json({ error: 'select at least one source' });
  }
  // Cache is per query AND source selection, so an IKEA-only result is never
  // served for a both-sources request.
  const cacheKey = `${[wantIkea && 'ikea', wantGoogle && 'google'].filter(Boolean).join('+')}::${fullQuery}`;

  const started = Date.now();

  if (!forceFresh) {
    const cached = cacheGet(cacheKey);
    if (cached) {
      return res.json({
        query: fullQuery,
        live: false,
        fetchedAt: cached.fetchedAt,
        tookMs: Date.now() - started,
        sources: summarize(cached.results),
        results: cached.results,
      });
    }
  }

  const [ikeaOutcome, gsOutcome] = await Promise.allSettled([
    wantIkea ? searchIkea({ fullQuery, baseQuery }) : Promise.resolve([]),
    wantGoogle ? searchGoogleShopping({ fullQuery }) : Promise.resolve([]),
  ]);

  const errors = [];
  if (ikeaOutcome.status === 'rejected') errors.push(`IKEA: ${ikeaOutcome.reason.message}`);
  if (gsOutcome.status === 'rejected') errors.push(`Google Shopping: ${gsOutcome.reason.message}`);

  let results = [
    ...(ikeaOutcome.status === 'fulfilled' ? ikeaOutcome.value : []),
    ...(gsOutcome.status === 'fulfilled' ? gsOutcome.value : []),
  ];

  if (!results.length) {
    return res.status(errors.length ? 502 : 200).json({
      query: fullQuery, live: true, results: [], sources: {}, errors,
      tookMs: Date.now() - started,
    });
  }

  results = results.map(enrichProduct);

  // LLM pass over listings still missing dimensions (top 25 to bound latency).
  const needsDims = results.filter((p) => !p.dims).slice(0, 25);
  await llmEnrich(needsDims);

  cacheSet(cacheKey, results);

  res.json({
    query: fullQuery,
    live: true,
    fetchedAt: Date.now(),
    tookMs: Date.now() - started,
    sources: summarize(results),
    errors: errors.length ? errors : undefined,
    results,
  });
});

function summarize(results) {
  const bySource = {};
  for (const r of results) bySource[r.source] = (bySource[r.source] ?? 0) + 1;
  return bySource;
}

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`Design Search API on http://localhost:${PORT}`);
  console.log(`  IKEA provider:            live, no key needed`);
  console.log(`  Google Shopping provider: ${serpApiEnabled() ? 'live (SerpApi key found)' : 'DISABLED — set SERPAPI_KEY in server/.env'}`);
  console.log(`  LLM enrichment:           ${llmEnabled() ? llmName() : 'deterministic parser only — set ANTHROPIC_API_KEY or GEMINI_API_KEY for AI extraction'}`);
});
