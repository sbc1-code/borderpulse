import { livePageTarget } from '../scripts/lib/live-page-paths.mjs';

// Crossing and city pages (/crossing/:slug/, /cruce/:slug/, /city/:id/,
// /ciudad/:id/) with the no-JS CBP block refreshed from the cached CBP feed.
// vercel.json rewrites the public paths here; the Vercel build moved the
// prerendered pages to /_live/ (scripts/stage-live-pages.mjs).
//
// Only the <main data-prerender> block changes. The head and h1 are copied
// byte for byte from the prerendered page (scripts/lib/live-page.mjs).
// On any failure (CBP down or slow, parse error, missing crossing, changed h1)
// the prerendered page is served unchanged. The CDN reuses a response for
// five minutes, then may serve it for up to an hour more while it revalidates
// in the background, so a quiet page never makes its next reader wait on CBP.
// The function runs at most about twelve times an hour per page, not once per
// visitor.
// The page keeps its own CBP retrieval and lane report clocks.
export const config = { maxDuration: 10 };

const FRESH = 'public, s-maxage=300, stale-while-revalidate=3600';
// A fallback page is reused for a shorter time so the next try comes sooner.
const FALLBACK = 'public, s-maxage=60, stale-while-revalidate=3600';
const STATIC_TIMEOUT_MS = 3_000;
const CBP_TIMEOUT_MS = 2_500;
const AGGREGATE_TIMEOUT_MS = 2_500;
// One CBP read per warm instance per minute, shared by every page it renders,
// so query strings that split the CDN cache do not multiply CBP requests.
const CBP_MEMO_MS = 60_000;

let cbpMemo = { at: 0, payload: null, pending: null };

function setCache(res, value) {
  if (!value) {
    res.setHeader('Cache-Control', 'no-store');
    return;
  }
  res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
  res.setHeader('Vercel-CDN-Cache-Control', value);
  res.setHeader('CDN-Cache-Control', value);
}

function send(res, status, body, cache, state) {
  res.status(status);
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  // Header values must be plain ASCII; an error message can carry anything.
  res.setHeader('X-BP-Live', String(state).replace(/[^\x20-\x7E]/g, '?').slice(0, 120));
  setCache(res, cache);
  res.end(body);
}

function queryValue(req, key) {
  const fromQuery = req.query?.[key];
  if (typeof fromQuery === 'string') return fromQuery;
  if (Array.isArray(fromQuery)) return undefined;
  try {
    return new URL(req.url || '/', 'https://borderpulse.com').searchParams.get(key) ?? undefined;
  } catch {
    return undefined;
  }
}

// Hosts to read this deployment's own files from, best first: the host the
// reader used (when it is ours), then in production the public domain (never
// behind Vercel Authentication), then the deployment URL.
function selfOrigins(req) {
  const env = process.env;
  const host = req.headers?.host;
  const allowed = ['borderpulse.com', 'www.borderpulse.com', env.VERCEL_URL, env.VERCEL_BRANCH_URL, env.VERCEL_PROJECT_PRODUCTION_URL].filter(Boolean);
  const order = [
    host && allowed.includes(host) ? host : null,
    env.VERCEL_ENV === 'production' ? (env.VERCEL_PROJECT_PRODUCTION_URL || 'borderpulse.com') : null,
    env.VERCEL_URL,
    env.VERCEL_PROJECT_PRODUCTION_URL || 'borderpulse.com',
  ].filter(Boolean);
  return [...new Set(order)].map(h => `https://${h}`);
}

// Preview deployments can sit behind Vercel Authentication. Pass the
// viewer's own Vercel session cookie and, if configured, the project's
// automation bypass so the function can read its own deployment's files.
function selfHeaders(req) {
  const headers = { 'User-Agent': 'borderpulse.com/1.0 (live-page)' };
  const jwt = String(req.headers?.cookie || '').split(/;\s*/).find(part => part.startsWith('_vercel_jwt='));
  if (jwt) headers.Cookie = jwt;
  if (process.env.VERCEL_AUTOMATION_BYPASS_SECRET) headers['x-vercel-protection-bypass'] = process.env.VERCEL_AUTOMATION_BYPASS_SECRET;
  return headers;
}

// A redirect or login page is never taken as the page: only 200 or 404 count.
// One retry on the next host, so a locked host does not send readers away.
async function readStatic(origins, target, headers) {
  let last;
  for (const origin of origins.slice(0, 2)) {
    try {
      const response = await fetch(`${origin}${target.internalPath}`, {
        headers,
        redirect: 'manual',
        signal: AbortSignal.timeout(STATIC_TIMEOUT_MS),
      });
      if (response.status === 200 || response.status === 404) {
        return { status: response.status, body: await response.text(), origin };
      }
      last = new Error(`status ${response.status} from ${origin}`);
    } catch (error) {
      last = error;
    }
  }
  throw last;
}

async function readCbp() {
  const now = Date.now();
  if (cbpMemo.payload && now - cbpMemo.at < CBP_MEMO_MS) return cbpMemo.payload;
  if (!cbpMemo.pending) {
    cbpMemo.pending = (async () => {
      const { CBP_URL, createCbpPayload } = await import('../scripts/fetch-cbp.mjs');
      const upstream = await fetch(CBP_URL, {
        headers: { 'User-Agent': 'borderpulse.com/1.0 (live-page-cache)' },
        signal: AbortSignal.timeout(CBP_TIMEOUT_MS),
      });
      if (!upstream.ok) throw new Error(`CBP source returned ${upstream.status}`);
      const payload = createCbpPayload(await upstream.json());
      cbpMemo = { at: Date.now(), payload, pending: null };
      return payload;
    })().finally(() => { cbpMemo.pending = null; });
  }
  return cbpMemo.pending;
}

// Same files the prerender read: the deployment's own /data/aggregates/.
// A missing file is what the prerender saw as null; any other failure fails
// the refresh so the city page is not rendered with less than it had.
async function readAggregates(origin, slugs, headers) {
  const entries = await Promise.all(slugs.map(async slug => {
    const response = await fetch(`${origin}/data/aggregates/${slug}.json`, {
      headers,
      signal: AbortSignal.timeout(AGGREGATE_TIMEOUT_MS),
    });
    if (response.status === 404) return [slug, null];
    if (!response.ok) throw new Error(`aggregate ${slug} returned ${response.status}`);
    return [slug, await response.json()];
  }));
  return Object.fromEntries(entries);
}

async function readLive(target, origin, headers) {
  const lib = await import('../scripts/lib/live-page.mjs');
  const [payload, aggregates] = await Promise.all([
    readCbp(),
    target.type === 'city' ? readAggregates(origin, lib.cityAggregateSlugs(target.slug), headers) : {},
  ]);
  return { lib, payload, aggregates };
}

function requestTarget(req) {
  return livePageTarget(queryValue(req, '__bp_kind'), queryValue(req, '__bp_slug'));
}

function redirectToStatic(res, target) {
  // The staged page is still a static file on this deployment.
  res.status(307);
  res.setHeader('Location', target.internalPath);
  res.setHeader('X-BP-Live', 'static-redirect');
  setCache(res, null);
  return res.end();
}

async function handle(req, res) {
  const target = requestTarget(req);
  if (!target) return send(res, 404, '<!doctype html><title>Page not found | Border Pulse</title><p>Page not found. <a href="/">Border Pulse</a></p>', FRESH, 'not-found');
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    return send(res, 405, 'Method not allowed', null, 'method');
  }

  const origins = selfOrigins(req);
  const headers = selfHeaders(req);
  const staticRead = readStatic(origins, target, headers);
  const liveRead = readLive(target, origins[0], headers);
  // Both settle on their own; neither rejection is left unhandled.
  const [staticResult, liveResult] = await Promise.allSettled([staticRead, liveRead]);

  if (staticResult.status === 'rejected') {
    console.error('[live-page] prerendered page unreadable', target.internalPath, staticResult.reason);
    return redirectToStatic(res, target);
  }
  const page = staticResult.value;
  if (page.status === 404) return send(res, 404, page.body, FRESH, 'not-found');

  if (liveResult.status === 'rejected') {
    console.error('[live-page] live data unavailable', target.publicPath, liveResult.reason);
    return send(res, 200, page.body, FALLBACK, 'static: live-data-unavailable');
  }
  const { lib, payload, aggregates } = liveResult.value;
  const out = lib.liveHtml(page.body, target, payload, aggregates);
  // Every staged crossing and city page has exactly one block; a page without
  // one is not ours (a login or challenge page), so it is never cached as ours.
  if (out.reason === 'no-block') {
    console.error('[live-page] staged page has no snapshot block', target.internalPath);
    return redirectToStatic(res, target);
  }
  if (!out.live) {
    console.error('[live-page] served prerendered page', target.publicPath, out.reason);
    return send(res, 200, out.html, FALLBACK, `static: ${out.reason}`);
  }
  return send(res, 200, out.html, FRESH, 'live');
}

// Last net: nothing in this feature may turn a page view into an error page.
export default async function handler(req, res) {
  try {
    return await handle(req, res);
  } catch (error) {
    console.error('[live-page] unexpected failure', error);
    const target = requestTarget(req);
    if (res.headersSent) return res.end();
    if (target) return redirectToStatic(res, target);
    return send(res, 404, 'Page not found', null, 'not-found');
  }
}
