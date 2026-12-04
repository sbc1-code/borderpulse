import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { snapshotHtml, injectSnapshot } from './lib/crossing-snapshot-html.mjs';
import { cityReportHtml } from './lib/city-report-html.mjs';
import { CBP_URL } from './fetch-cbp.mjs';
import { buildSlugMap } from '../src/lib/slugs.js';
import { REPORT_CITIES } from '../src/lib/cityReports.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const bundled = JSON.parse(read('public/data/crossings.json'));
const rawFeed = read('scripts/fixtures/cbp-bwtpublicmod-2026-11-02.json');
const shell = read('index.html');
const { portToSlug } = buildSlugMap(bundled.crossings);
const slugPort = Object.fromEntries(Object.entries(portToSlug).map(([port, slug]) => [slug, port]));

const sanYsidro = injectSnapshot(
  shell.replace(/<title>[^<]*<\/title>/, '<title>San Ysidro border wait times today &amp; live cameras | Border Pulse</title>'),
  snapshotHtml([bundled.crossings.find(c => c.port_number === slugPort['san-ysidro'])], portToSlug, bundled.fetched_at, true),
);
const juarez = REPORT_CITIES.find(c => c.id === 'juarez');
const juarezPage = injectSnapshot(shell, cityReportHtml(juarez, bundled.crossings, bundled.fetched_at, 'en', {}));
const notFoundPage = read('public/404.html');

// Each test loads its own copy so the one-minute CBP memo starts empty.
let copy = 0;
const freshHandler = async () => (await import(`../api/live-page.js?copy=${++copy}`)).default;

function request(kind, slug, extra = {}) {
  return { method: 'GET', query: { __bp_kind: kind, __bp_slug: slug }, headers: { host: 'borderpulse.com' }, url: '/api/live-page', ...extra };
}

function response() {
  return {
    headers: {},
    headersSent: false,
    status(code) { this.statusCode = code; return this; },
    setHeader(key, value) {
      if (/[^\x20-\x7E]/.test(String(value))) throw new TypeError(`Invalid character in header ${key}`);
      this.headers[key] = value;
    },
    end(body) { this.body = body === undefined ? undefined : String(body); this.headersSent = true; },
  };
}

// Routes the function's requests: its own staged pages and aggregates, and CBP.
function network({ cbp = () => new Response(rawFeed), pages = {}, aggregates = () => null } = {}) {
  const calls = [];
  const impl = async (url, options = {}) => {
    calls.push({ url: String(url), headers: options.headers || {} });
    const u = new URL(url);
    if (String(url) === CBP_URL) return cbp();
    if (u.pathname.startsWith('/data/aggregates/')) {
      const out = aggregates(u.pathname.split('/').pop().replace(/\.json$/, ''));
      if (out instanceof Response) return out;
      if (out === null) return new Response('missing', { status: 404 });
      return new Response(JSON.stringify(out));
    }
    if (Object.hasOwn(pages, u.pathname)) {
      const page = pages[u.pathname];
      if (page instanceof Error) throw page;
      if (page instanceof Response) return page;
      return new Response(page, { headers: { 'Content-Type': 'text/html' } });
    }
    return new Response(notFoundPage, { status: 404 });
  };
  return { impl, calls };
}

const headOf = html => html.slice(0, html.indexOf('</head>'));
const h1Of = html => html.match(/<h1>[\s\S]*?<\/h1>/g);

test('a crossing page gets the live CBP block with the prerendered head and h1, cached for five minutes', async t => {
  const net = network({ pages: { '/_live/crossing/san-ysidro/': sanYsidro } });
  t.mock.method(globalThis, 'fetch', net.impl);
  const res = response();
  await (await freshHandler())(request('crossing', 'san-ysidro'), res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.headers['X-BP-Live'], 'live');
  assert.equal(res.headers['Content-Type'], 'text/html; charset=utf-8');
  assert.equal(res.headers['Vercel-CDN-Cache-Control'], 'public, s-maxage=300, stale-while-revalidate=3600');
  assert.equal(res.headers['CDN-Cache-Control'], 'public, s-maxage=300, stale-while-revalidate=3600');
  assert.equal(res.headers['Cache-Control'], 'public, max-age=0, must-revalidate');
  assert.equal(headOf(res.body), headOf(sanYsidro));
  assert.deepEqual(h1Of(res.body), ['<h1>San Ysidro border wait times</h1>']);
  assert.notEqual(res.body, sanYsidro);
  assert.doesNotMatch(res.body, new RegExp(bundled.fetched_at.replaceAll('.', '\\.')));
  assert.ok(net.calls.some(call => call.url === 'https://borderpulse.com/_live/crossing/san-ysidro/'));
  assert.equal(net.calls.filter(call => call.url === CBP_URL).length, 1);
});

for (const [label, cbp] of [
  ['CBP outage', () => { throw new Error('connect ETIMEDOUT'); }],
  ['CBP HTTP error', () => new Response('busy', { status: 503 })],
  ['CBP malformed body', () => new Response('{"error":"bad"}')],
  ['CBP collapsed feed', () => new Response('[]')],
]) test(`${label}: the prerendered page is served unchanged, cached briefly`, async t => {
  t.mock.method(globalThis, 'fetch', network({ cbp, pages: { '/_live/crossing/san-ysidro/': sanYsidro } }).impl);
  const res = response();
  await (await freshHandler())(request('crossing', 'san-ysidro'), res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.body, sanYsidro);
  assert.equal(res.headers['X-BP-Live'], 'static: live-data-unavailable');
  assert.equal(res.headers['Vercel-CDN-Cache-Control'], 'public, s-maxage=60, stale-while-revalidate=3600');
});

test('a changed h1 in the live feed serves the prerendered page unchanged', async t => {
  const renamed = JSON.parse(rawFeed).map(row => ({ ...row }));
  t.mock.method(globalThis, 'fetch', network({ cbp: () => new Response(JSON.stringify(renamed)), pages: { '/_live/crossing/san-ysidro/': sanYsidro.replace('<h1>San Ysidro border wait times</h1>', '<h1>Frozen heading</h1>') } }).impl);
  const res = response();
  await (await freshHandler())(request('crossing', 'san-ysidro'), res);
  assert.equal(res.statusCode, 200);
  assert.match(res.body, /<h1>Frozen heading<\/h1>/);
  assert.equal(res.headers['X-BP-Live'], 'static: h1-changed');
});

test('a city page reads its aggregates from the deployment and refreshes', async t => {
  const seen = [];
  const net = network({ pages: { '/_live/city/juarez/': juarezPage }, aggregates: slug => { seen.push(slug); return null; } });
  t.mock.method(globalThis, 'fetch', net.impl);
  const res = response();
  await (await freshHandler())(request('city', 'juarez'), res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.headers['X-BP-Live'], 'live');
  assert.equal(headOf(res.body), headOf(juarezPage));
  assert.deepEqual(seen.sort(), juarez.crossings.map(([slug]) => slug).sort());
});

test('a failing aggregate read keeps the prerendered city page', async t => {
  t.mock.method(globalThis, 'fetch', network({ pages: { '/_live/city/juarez/': juarezPage }, aggregates: () => new Response('err', { status: 500 }) }).impl);
  const res = response();
  await (await freshHandler())(request('city', 'juarez'), res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.body, juarezPage);
  assert.equal(res.headers['X-BP-Live'], 'static: live-data-unavailable');
});

test('an unknown slug returns the site 404 page, not an error', async t => {
  t.mock.method(globalThis, 'fetch', network().impl);
  const res = response();
  await (await freshHandler())(request('crossing', 'no-such-bridge'), res);
  assert.equal(res.statusCode, 404);
  assert.equal(res.body, notFoundPage);
});

test('an unreadable staged page redirects to the static copy instead of failing', async t => {
  for (const page of [new Error('socket hang up'), new Response('auth', { status: 401 }), new Response('oops', { status: 500 })]) {
    t.mock.method(globalThis, 'fetch', network({ pages: { '/_live/cruce/san-ysidro/': page } }).impl);
    const res = response();
    await (await freshHandler())(request('cruce', 'san-ysidro'), res);
    assert.equal(res.statusCode, 307);
    assert.equal(res.headers.Location, '/_live/cruce/san-ysidro/');
    assert.equal(res.headers['Cache-Control'], 'no-store');
    t.mock.restoreAll();
  }
});

test('a login page or redirect from the first host is never served; the next host is tried', async t => {
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, options = {}) => {
    calls.push({ url: String(url), redirect: options.redirect });
    if (String(url) === CBP_URL) return new Response(rawFeed);
    if (String(url).startsWith('https://borderpulse.com/')) return new Response('', { status: 302, headers: { Location: '/login' } });
    return new Response(sanYsidro, { headers: { 'Content-Type': 'text/html' } });
  });
  const saved = { ...process.env };
  process.env.VERCEL_URL = 'bp-abc.vercel.app';
  t.after(() => { for (const k of ['VERCEL_URL']) if (!(k in saved)) delete process.env[k]; else process.env[k] = saved[k]; });
  const res = response();
  await (await freshHandler())(request('crossing', 'san-ysidro'), res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.headers['X-BP-Live'], 'live');
  const own = calls.filter(c => c.url.endsWith('/_live/crossing/san-ysidro/'));
  assert.deepEqual(own.map(c => new URL(c.url).host), ['borderpulse.com', 'bp-abc.vercel.app']);
  assert.ok(own.every(c => c.redirect === 'manual'));
});

test('a 200 page without the snapshot block is not served or cached as the page', async t => {
  t.mock.method(globalThis, 'fetch', network({ pages: { '/_live/crossing/san-ysidro/': '<!doctype html><title>Log in</title><p>Vercel</p>' } }).impl);
  const res = response();
  await (await freshHandler())(request('crossing', 'san-ysidro'), res);
  assert.equal(res.statusCode, 307);
  assert.equal(res.headers['Cache-Control'], 'no-store');
});

test('bad input never reaches the network', async t => {
  t.mock.method(globalThis, 'fetch', async () => assert.fail('must not fetch'));
  for (const req of [request('crossing', '../index'), request('blog', 'x'), request('crossing', ['a', 'b']), { method: 'GET', headers: {} }]) {
    const res = response();
    await (await freshHandler())(req, res);
    assert.equal(res.statusCode, 404);
  }
  const res = response();
  await (await freshHandler())(request('crossing', 'san-ysidro', { method: 'POST' }), res);
  assert.equal(res.statusCode, 405);
});

test('the function reads only its own deployment and forwards only the Vercel session cookie', async t => {
  const net = network({ pages: { '/_live/crossing/san-ysidro/': sanYsidro } });
  t.mock.method(globalThis, 'fetch', net.impl);
  const res = response();
  await (await freshHandler())(request('crossing', 'san-ysidro', { headers: { host: 'evil.example', cookie: 'a=1; _vercel_jwt=tok; b=2' } }), res);
  const own = net.calls.find(call => call.url.endsWith('/_live/crossing/san-ysidro/'));
  assert.ok(!own.url.includes('evil.example'));
  assert.equal(own.headers.Cookie, '_vercel_jwt=tok');
  assert.equal(net.calls.find(call => call.url === CBP_URL).headers.Cookie, undefined);
});

test('one warm instance reads CBP at most once a minute across pages', async t => {
  const net = network({ pages: { '/_live/crossing/san-ysidro/': sanYsidro, '/_live/city/juarez/': juarezPage } });
  t.mock.method(globalThis, 'fetch', net.impl);
  const handler = await freshHandler();
  for (const req of [request('crossing', 'san-ysidro'), request('city', 'juarez'), request('crossing', 'san-ysidro', { query: { __bp_kind: 'crossing', __bp_slug: 'san-ysidro', fbclid: 'x' } })]) {
    const res = response();
    await handler(req, res);
    assert.equal(res.headers['X-BP-Live'], 'live');
  }
  assert.equal(net.calls.filter(call => call.url === CBP_URL).length, 1);
});
