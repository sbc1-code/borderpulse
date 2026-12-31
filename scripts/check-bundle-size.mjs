#!/usr/bin/env node
/**
 * Fails the build when a page downloads more JavaScript up front than its
 * budget allows.
 *
 * What is measured: for each route, the entry chunk, every chunk it imports
 * statically, and the route's own chunk with its static imports. That is what
 * a phone on cellular data at a bridge has to download before the page can
 * show a wait. Chunks behind import() (the map, charts, share dialog) load on
 * demand and are not counted.
 *
 * Why not the entry chunk alone: until 2026-11-30 this check measured only
 * index-*.js (62.6 KB) while the entry statically imported two vendor chunks,
 * so every page really downloaded 238 KB. A budget on one file let the other
 * 176 KB go unseen. Budgets here are on the whole set, in GZIP.
 *
 * Raise a budget deliberately, in a commit that says why.
 */
import fs from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import { readChunks, staticClosure, chunkFor, entryChunks, closureGzipKb } from './lib/route-chunks.mjs';

const DIST = path.resolve(process.cwd(), 'dist');
const ASSETS = path.join(DIST, 'assets');

// Set 2026-11-30 after the split (before: every page downloaded 238 KB or more,
// guides 486 KB). Each budget leaves a few KB over what the build measured that
// day; the run prints the current figure for every line.
const ROUTE_BUDGETS = [
  { label: 'shell (every page)', route: null, maxGzipKb: 84 },
  // 124 -> 125 (2026-12-03): the home camera picker now carries the four Laredo bridges' still
  // views (cameras.js), and loading the camera block on demand on crossing pages split it into
  // its own chunk: 123.8 to 124.0. The same change took the crossing page from 139.6 to 136.8.
  { label: 'home', route: 'Dashboard', maxGzipKb: 125 },
  // 134 -> 139 (2026-12-01): the wait-alert card adds 5.1 KB (129.5 to 134.6). It sits right under
  // the answer, so it ships with the page: loading it late would push the ad down as it arrived.
  { label: 'crossing page', route: 'CrossingDetail', maxGzipKb: 139 },
  // 107 -> 108 (2026-12-04): Spanish pages show CBP's report clock in Spanish (cbpClock.js) in
  // every crossing row, so it ships with the page: 106.9 to 107.1.
  // 108 -> 109 (2026-12-07): the city report reads the shared blog index, and each new guide adds
  // its entry there (about 0.15 KB each). The Nogales and Eagle Pass camera guides (EN/ES) take it
  // just past 108.0.
  // 109 -> 110 (2026-12-28): the bottom Google spot on city pages without a card adds the ad flag;
  // the ad itself stays in its own lazy chunk.
  // 110 -> 111 (2026-12-31): three return guide pairs (Nuevo Laredo, Piedras Negras, Acuña) add six
  // shared index entries; measured 110.1 on the PR branch.
  { label: 'city report', route: 'CityGuide', maxGzipKb: 111 },
  // 120 -> 125 and 111 -> 116 (2026-12-02): every published guide adds its index entry (title,
  // description, tags) to the shared blog index, about 0.15 KB each. The one-time mega build adds
  // 24 guides, measured at +3.3 KB on both pages (120.3 to 123.5, 110.7 to 114.0).
  // 125 -> 126 (2026-12-07): the new camera guides add their index entries and the guide page
  // registers the on-demand camera block and end-of-guide ad spot: 124.5 to 125.2.
  // 126 -> 127 (2026-12-16): the holiday border waits data story (EN/ES) adds two index entries:
  // 125.9 to 126.3, measured on main vs the PR branch.
  // 127 -> 129 (2026-12-30): five trip guide pairs (Ensenada, San Felipe, San Carlos-Hermosillo,
  // Chihuahua City, Monterrey) add ten index entries: 126.4 to 128.3, measured on main vs the PR
  // branch. Each guide adds about 0.19 KB here, so loading the index on demand is the next fix.
  // 129 -> 130 (2026-12-31): the same six index entries: 128.8 on main after the Matamoros and
  // Mexicali guides, 129.4 on the PR branch.
  // 130 -> 131 (2026-12-31): three Arizona return guide pairs add six more index entries; measured
  // 130.0 on the PR branch, so there was no headroom left.
  // 131 -> 132 (2026-12-31): two more return guide pairs (Nuevo Progreso, Roma and Rio Grande City);
  // measured 131.0 on the PR branch. Each pair adds about 0.2 KB because the guide list ships with
  // the page; loading that list on demand is the next fix before more raises.
  { label: 'guide', route: 'BlogPost', maxGzipKb: 132 },
  { label: 'guide index', route: 'Blog', maxGzipKb: 116 },
  // 107 -> 108 (2026-12-11): the best-time page builds its title with fitTitle (detailTitles.js and
  // searchSnippet.js) so the tab title matches the prerendered one and fits in 60 characters:
  // 107.0 to 107.4.
  // 108 -> 109 (2026-12-19): sponsor cards count a view once per page when half on screen
  // (sponsor-view), so each card can report a tap rate. The best-time page carries the card
  // measured 107.8 KB on main and 108.0 KB with the view count.
  { label: 'best time', route: 'BestTime', maxGzipKb: 109 },
];
// Each guide's text is its own chunk on top of the guide page. A guide that
// imports a chart or a component library would show up here.
const GUIDE_BODY_BUDGET = { label: 'largest guide body', maxGzipKb: 9 };
const GUIDES_DIR = path.resolve(process.cwd(), 'src/content/blog');
const CSS_BUDGET = { label: 'css', pattern: /^index-.*\.css$/, maxGzipKb: 18 };

if (!fs.existsSync(ASSETS)) {
  console.error('[bundle] dist/assets not found. Run `npm run build` first.');
  process.exit(1);
}

const chunks = readChunks(DIST);
const { entry, preloads } = entryChunks(DIST);
let failed = false;

if (!entry) {
  console.error('[bundle] no entry script found in dist/index.html');
  process.exit(1);
}

for (const budget of ROUTE_BUDGETS) {
  const routeChunk = budget.route ? chunkFor(chunks, budget.route) : null;
  if (budget.route && !routeChunk) {
    console.error(`[bundle] no chunk found for route module ${budget.route}; is it still lazy-loaded in src/App.jsx?`);
    failed = true;
    continue;
  }
  const files = staticClosure(chunks, [entry, ...preloads, ...(routeChunk ? [routeChunk] : [])]);
  const gzipKb = closureGzipKb(chunks, files);
  const ok = gzipKb <= budget.maxGzipKb;
  const line = `[bundle] ${budget.label.padEnd(20)} ${gzipKb.toFixed(1).padStart(6)} KB gzip in ${String(files.length).padStart(2)} files (budget ${budget.maxGzipKb} KB)`;
  if (ok) console.log(`${line}  OK`);
  else {
    console.error(`${line}  OVER BUDGET`);
    const largest = [...files].sort((a, b) => chunks.gzipBytes.get(b) - chunks.gzipBytes.get(a)).slice(0, 5);
    for (const file of largest) console.error(`[bundle]     ${(chunks.gzipBytes.get(file) / 1024).toFixed(1).padStart(6)} KB  ${file}`);
    failed = true;
  }
}

const guidePage = chunkFor(chunks, 'BlogPost');
if (guidePage && fs.existsSync(GUIDES_DIR)) {
  const page = staticClosure(chunks, [entry, ...preloads, guidePage]);
  const pageKb = closureGzipKb(chunks, page);
  let largest = { gzipKb: 0, name: null };
  let found = 0;
  for (const file of fs.readdirSync(GUIDES_DIR).filter((name) => name.endsWith('.mdx'))) {
    const body = chunkFor(chunks, file.replace(/\.mdx$/, ''));
    if (!body) continue;
    found += 1;
    const gzipKb = closureGzipKb(chunks, staticClosure(chunks, [...page, body])) - pageKb;
    if (gzipKb > largest.gzipKb) largest = { gzipKb, name: file };
  }
  if (!found) {
    console.error('[bundle] no guide body chunks found; are guides still loaded one by one in src/lib/blog-runtime.js?');
    failed = true;
  } else {
    const ok = largest.gzipKb <= GUIDE_BODY_BUDGET.maxGzipKb;
    const line = `[bundle] ${GUIDE_BODY_BUDGET.label.padEnd(20)} ${largest.gzipKb.toFixed(1).padStart(6)} KB gzip, ${largest.name}, of ${found} guides (budget ${GUIDE_BODY_BUDGET.maxGzipKb} KB)`;
    if (ok) console.log(`${line}  OK`);
    else { console.error(`${line}  OVER BUDGET`); failed = true; }
  }
}

const css = fs.readdirSync(ASSETS).find((file) => CSS_BUDGET.pattern.test(file));
if (!css) {
  console.error(`[bundle] no file matched ${CSS_BUDGET.pattern} in dist/assets`);
  failed = true;
} else {
  const gzipKb = gzipSync(fs.readFileSync(path.join(ASSETS, css))).length / 1024;
  const line = `[bundle] ${CSS_BUDGET.label.padEnd(20)} ${gzipKb.toFixed(1).padStart(6)} KB gzip (budget ${CSS_BUDGET.maxGzipKb} KB)`;
  if (gzipKb <= CSS_BUDGET.maxGzipKb) console.log(`${line}  OK`);
  else { console.error(`${line}  OVER BUDGET`); failed = true; }
}

if (failed) {
  console.error(
    '\n[bundle] A page went over its JavaScript budget. Trim the addition, put it ' +
    'behind import() so it loads on demand, or raise the budget in ' +
    'scripts/check-bundle-size.mjs with a commit message explaining why.',
  );
  process.exit(1);
}
