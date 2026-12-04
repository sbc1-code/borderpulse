import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { snapshotHtml, injectSnapshot } from './lib/crossing-snapshot-html.mjs';
import { cityReportHtml } from './lib/city-report-html.mjs';
import { liveHtml, liveBlock, findPrerenderBlock, cityAggregateSlugs } from './lib/live-page.mjs';
import { livePageTarget, LIVE_PAGE_KINDS } from './lib/live-page-paths.mjs';
import { stageLivePages, restoreLivePages } from './stage-live-pages.mjs';
import { buildSlugMap } from '../src/lib/slugs.js';
import { REPORT_CITIES, cityReportMeta } from '../src/lib/cityReports.js';
import { crossingSearchDescription, crossingSearchHeading, crossingSearchTitle } from '../src/lib/crossingSeo.js';
import { cameraSourceFor } from '../src/lib/cameras.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const bundled = JSON.parse(read('public/data/crossings.json'));
const shell = read('index.html');
const frozen = JSON.parse(read('scripts/fixtures/frozen-search-snippets.json'));
const { portToSlug } = buildSlugMap(bundled.crossings);

// Titles, descriptions and h1 frozen for the search measurement until 2026-12-28.
const FROZEN_SLUGS = [
  'san-ysidro', 'nogales-mariposa', 'nogales-deconcini', 'eagle-pass-bridge-i', 'eagle-pass-bridge-ii',
  'progreso-donna-international-bridge', 'otay-mesa', 'tecate', 'santa-teresa-santa-teresa-port-of-entry',
  'san-luis-san-luis-i', 'hidalgo-pharr-anzalduas-international-bridge', 'hidalgo-pharr-hidalgo',
  'brownsville-los-indios', 'calexico-west', 'lukeville', 'el-paso-bridge-of-the-americas-bota',
];

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// A page shaped like the prerender's: the real Vite shell with the page's own
// title, description, canonical and JSON-LD, and the visible block in #root.
function pageShell({ lang, title, desc, canonical }) {
  return shell
    .replace('<html lang="en">', `<html lang="${lang}">`)
    .replace(/<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`)
    .replace(/<meta name="description" content="[^"]*" \/>/, `<meta name="description" content="${esc(desc)}" />`)
    .replace(/<link rel="canonical" href="[^"]*" \/>/, `<link rel="canonical" href="${canonical}" />`)
    .replace('</head>', `<script type="application/ld+json">${JSON.stringify({ '@type': 'Place', url: canonical })}</script>\n</head>`);
}

function crossingPage(doc, slug, lang) {
  const { portToSlug: slugs } = buildSlugMap(doc.crossings);
  const crossing = doc.crossings.find(c => slugs[c.port_number] === slug);
  const kind = lang === 'es' ? 'cruce' : 'crossing';
  const camera = cameraSourceFor(crossing.port_number)?.kind;
  const head = pageShell({
    lang,
    title: crossingSearchTitle(crossing, lang, camera),
    desc: crossingSearchDescription(crossing, lang, { bestHour: 4, hasCameras: Boolean(camera) }),
    canonical: `https://borderpulse.com/${kind}/${slug}/`,
  });
  return injectSnapshot(head, snapshotHtml([crossing], slugs, doc.fetched_at, true, lang === 'es' ? { lang: 'es' } : {}), lang === 'es' ? { lang: 'es' } : {});
}

function cityPage(doc, city, lang, aggregates = {}) {
  const { title, desc } = cityReportMeta(city, lang);
  const head = pageShell({ lang, title, desc, canonical: `https://borderpulse.com/${lang === 'es' ? 'ciudad' : 'city'}/${city.id}/` });
  return injectSnapshot(head, cityReportHtml(city, doc.crossings, doc.fetched_at, lang, aggregates));
}

// A newer feed: every reported lane is 17 minutes longer, with a new report
// clock and retrieval time, and nothing else about the crossings changes.
function newerFeed(doc, fetchedAt = '2026-12-04T15:07:00.000Z') {
  return {
    ...doc,
    fetched_at: fetchedAt,
    crossings: doc.crossings.map(c => ({
      ...c,
      lanes: Object.fromEntries(Object.entries(c.lanes || {}).map(([key, lane]) => [key, lane && typeof lane === 'object'
        ? { ...lane, delay_minutes: Number.isFinite(Number(lane.delay_minutes)) ? Number(lane.delay_minutes) + 17 : lane.delay_minutes, update_time: 'At 7:07 am PST' }
        : lane])),
    })),
  };
}

const headOf = html => html.slice(0, html.indexOf('</head>') + '</head>'.length);
const h1Of = html => html.match(/<h1>[\s\S]*?<\/h1>/g);

function assertOnlyBlockChanged(before, after, marker, label) {
  const a = findPrerenderBlock(before, marker);
  const b = findPrerenderBlock(after, marker);
  assert.ok(a && b, `${label}: block found`);
  assert.equal(headOf(after), headOf(before), `${label}: head byte-identical`);
  assert.equal(after.slice(0, b.start), before.slice(0, a.start), `${label}: everything before the block`);
  assert.equal(after.slice(b.end), before.slice(a.end), `${label}: everything after the block`);
  assert.deepEqual(h1Of(after), h1Of(before), `${label}: h1 identical`);
  assert.notEqual(b.block, a.block, `${label}: block refreshed`);
}

test('frozen crossings keep head and h1 byte-identical while the minutes refresh (EN/ES)', () => {
  const live = newerFeed(bundled);
  for (const slug of FROZEN_SLUGS) {
    assert.ok(Object.values(portToSlug).includes(slug), `${slug} is in the bundled feed`);
    const snippet = frozen.bridges.find(b => b.slug === slug);
    for (const [kind, lang] of [['crossing', 'en'], ['cruce', 'es']]) {
      const before = crossingPage(bundled, slug, lang);
      const out = liveHtml(before, livePageTarget(kind, slug), live);
      assert.equal(out.live, true, `${slug} ${lang}: ${out.reason}`);
      assertOnlyBlockChanged(before, out.html, 'crossing-snapshot', `${slug} ${lang}`);
      assert.match(out.html, /2026-12-04T15:07:00\.000Z/);
      assert.match(out.html, /At 7:07 am PST/);
      if (snippet) {
        assert.ok(out.html.includes(`<title>${esc(snippet[lang].title)}</title>`), `${slug} ${lang}: frozen title`);
        assert.ok(out.html.includes(`content="${esc(snippet[lang].description)}"`), `${slug} ${lang}: frozen description`);
        assert.deepEqual(h1Of(out.html), [`<h1>${esc(snippet[lang].h1)}</h1>`], `${slug} ${lang}: frozen h1`);
      } else {
        const crossing = bundled.crossings.find(c => portToSlug[c.port_number] === slug);
        assert.deepEqual(h1Of(out.html), [`<h1>${esc(crossingSearchHeading(crossing, lang))}</h1>`]);
      }
    }
  }
});

test('every crossing and city page refreshes to exactly what the prerender would write from the newer feed', () => {
  const live = newerFeed(bundled);
  for (const crossing of bundled.crossings) {
    const slug = portToSlug[crossing.port_number];
    if (!slug) continue;
    for (const [kind, lang] of [['crossing', 'en'], ['cruce', 'es']]) {
      const out = liveHtml(crossingPage(bundled, slug, lang), livePageTarget(kind, slug), live);
      assert.equal(out.live, true, `${slug} ${lang}: ${out.reason}`);
      // The refreshed page equals a full prerender with the newer feed, since
      // the head does not depend on the minutes.
      assert.equal(out.html, crossingPage(live, slug, lang), `${slug} ${lang}`);
    }
  }
  assert.ok(REPORT_CITIES.length >= 10);
  const aggregatesFor = city => Object.fromEntries(cityAggregateSlugs(city.id).map(slug => {
    const file = path.join(root, 'public/data/aggregates', `${slug}.json`);
    return [slug, fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : null];
  }));
  for (const city of REPORT_CITIES) {
    for (const [kind, lang] of [['city', 'en'], ['ciudad', 'es']]) {
      const aggregates = aggregatesFor(city);
      const before = cityPage(bundled, city, lang, aggregates);
      const out = liveHtml(before, livePageTarget(kind, city.id), live, aggregates);
      assert.equal(out.live, true, `${city.id} ${lang}: ${out.reason}`);
      assertOnlyBlockChanged(before, out.html, 'city-report', `${city.id} ${lang}`);
      assert.equal(out.html, cityPage(live, city, lang, aggregates), `${city.id} ${lang}`);
    }
  }
});

test('any doubt serves the prerendered page unchanged', () => {
  const slug = 'san-ysidro';
  const target = livePageTarget('crossing', slug);
  const before = crossingPage(bundled, slug, 'en');
  const live = newerFeed(bundled);
  const port = Object.keys(portToSlug).find(p => portToSlug[p] === slug);
  const cases = [
    ['missing crossing', before, { ...live, crossings: live.crossings.filter(c => c.port_number !== port) }],
    ['renamed crossing changes the h1', before, { ...live, crossings: live.crossings.map(c => c.port_number === port ? { ...c, name: 'San Ysidro Renamed' } : c) }],
    ['no payload', before, null],
    ['empty feed', before, { fetched_at: live.fetched_at, crossings: [] }],
    ['bad timestamp', before, { ...live, fetched_at: 'soon' }],
    ['page without a block', shell, live],
    ['page with two blocks', before.replace('</body>', `${findPrerenderBlock(before, 'crossing-snapshot').block}</body>`), live],
    ['not a string', undefined, live],
  ];
  const reasons = {
    'missing crossing': /not in the payload/, 'renamed crossing changes the h1': /^h1-changed$/, 'bad timestamp': /fetched_at/,
    'page without a block': /^no-block$/, 'page with two blocks': /^no-block$/,
  };
  for (const [label, html, payload] of cases) {
    const out = liveHtml(html, target, payload);
    assert.equal(out.live, false, label);
    if (reasons[label]) assert.match(out.reason, reasons[label], label);
    assert.equal(out.html, html, `${label}: unchanged`);
    assert.ok(out.reason, label);
  }
  assert.equal(liveHtml(before, { ...target, marker: 'city-report' }, live).live, false, 'marker mismatch');
  assert.throws(() => liveBlock({ type: 'city', slug: 'nowhere', lang: 'en' }, live));
});

test('only the four page kinds with a plain slug reach the internal read', () => {
  assert.deepEqual(Object.keys(LIVE_PAGE_KINDS), ['crossing', 'cruce', 'city', 'ciudad']);
  assert.equal(livePageTarget('crossing', 'san-ysidro').internalPath, '/_live/crossing/san-ysidro/');
  assert.equal(livePageTarget('ciudad', 'juarez').publicPath, '/ciudad/juarez/');
  for (const [kind, slug] of [['crossing', '../index'], ['crossing', 'a/b'], ['crossing', 'San-Ysidro'], ['crossing', ''],
    ['crossing', undefined], ['blog', 'x'], ['__proto__', 'x'], ['constructor', 'x'], ['crossing', '-x'], ['city', 'a'.repeat(200)]]) {
    assert.equal(livePageTarget(kind, slug), null, `${kind} ${slug}`);
  }
  assert.ok(cityAggregateSlugs('juarez').length >= 3);
  assert.deepEqual(cityAggregateSlugs('nowhere'), []);
});

test('staging moves crossing and city pages under _live and restore puts them back', () => {
  const dist = fs.mkdtempSync(path.join(os.tmpdir(), 'bp-live-'));
  const write = (rel, body) => { fs.mkdirSync(path.dirname(path.join(dist, rel)), { recursive: true }); fs.writeFileSync(path.join(dist, rel), body); };
  write('index.html', 'home');
  write('crossing/san-ysidro/index.html', 'en');
  write('cruce/san-ysidro/index.html', 'es');
  write('city/tijuana/index.html', 'city');
  write('ciudad/tijuana/index.html', 'ciudad');
  write('best-time/san-ysidro/index.html', 'best');
  write('embed/city/tijuana/index.html', 'embed');
  assert.deepEqual(stageLivePages(dist), { crossing: 1, cruce: 1, city: 1, ciudad: 1 });
  assert.equal(fs.readFileSync(path.join(dist, '_live/crossing/san-ysidro/index.html'), 'utf8'), 'en');
  assert.equal(fs.readFileSync(path.join(dist, '_live/ciudad/tijuana/index.html'), 'utf8'), 'ciudad');
  assert.equal(fs.existsSync(path.join(dist, 'crossing')), false);
  assert.equal(fs.existsSync(path.join(dist, 'city')), false);
  assert.equal(fs.readFileSync(path.join(dist, 'best-time/san-ysidro/index.html'), 'utf8'), 'best');
  assert.equal(fs.readFileSync(path.join(dist, 'embed/city/tijuana/index.html'), 'utf8'), 'embed');
  assert.deepEqual(restoreLivePages(dist), { crossing: 1, cruce: 1, city: 1, ciudad: 1 });
  assert.equal(fs.readFileSync(path.join(dist, 'crossing/san-ysidro/index.html'), 'utf8'), 'en');
  assert.equal(fs.existsSync(path.join(dist, '_live')), false);
  fs.rmSync(dist, { recursive: true, force: true });
});

test('vercel.json stages the pages and rewrites each public path to the live function', () => {
  const v = JSON.parse(read('vercel.json'));
  assert.match(v.buildCommand, /^VITE_PUBLIC_CBP_API=true npm run build && node scripts\/stage-live-pages\.mjs$/);
  for (const kind of Object.keys(LIVE_PAGE_KINDS)) {
    for (const source of [`/${kind}/:slug`, `/${kind}/:slug/`]) {
      const rule = v.rewrites.find(r => r.source === source);
      assert.ok(rule, source);
      assert.equal(rule.destination, `/api/live-page?__bp_kind=${kind}&__bp_slug=:slug`);
    }
  }
  for (const source of ['/s/:slug', '/snapshot/', '/data/latest/crossings.json']) {
    assert.ok(v.rewrites.some(r => r.source === source), `kept ${source}`);
  }
  assert.ok(v.headers.some(h => h.source === '/_live/(.*)' && h.headers.some(x => x.key === 'X-Robots-Tag' && /noindex/.test(x.value))));
  const workflow = read('.github/workflows/publish-vercel.yml');
  assert.ok(workflow.indexOf('stage-live-pages.mjs --restore') < workflow.indexOf('run: npm test'), 'release checks see the public paths');
});
