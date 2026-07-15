// Disk cache of live search results, keyed by query. Same layer the production
// architecture uses — repeated searches are instant, fresh ones go to the internet.

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const CACHE_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data', 'cache');
const TTL_MS = 12 * 60 * 60 * 1000; // 12 hours

fs.mkdirSync(CACHE_DIR, { recursive: true });

function keyFor(query) {
  return crypto.createHash('sha1').update(query.toLowerCase().trim()).digest('hex').slice(0, 20);
}

export function cacheGet(query) {
  try {
    const file = path.join(CACHE_DIR, `${keyFor(query)}.json`);
    const { ts, results } = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (Date.now() - ts > TTL_MS) return null;
    return { results, fetchedAt: ts };
  } catch {
    return null;
  }
}

export function cacheSet(query, results) {
  const file = path.join(CACHE_DIR, `${keyFor(query)}.json`);
  fs.writeFileSync(file, JSON.stringify({ ts: Date.now(), query, results }));
}
