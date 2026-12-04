import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { LIVE_DIR, LIVE_PAGE_KINDS, isLiveSlug } from './lib/live-page-paths.mjs';

// Vercel serves a static file before it applies a vercel.json rewrite. The
// Vercel build command runs this after `npm run build` to move each
// prerendered crossing and city page from dist/<kind>/<slug>/ to
// dist/_live/<kind>/<slug>/, so /crossing/<slug>/ and the other three kinds
// reach api/live-page.js. The function serves the same page with a fresher
// CBP block and falls back to the staged page unchanged.
//
// `--restore` moves the pages back, for release checks that read dist/ at the
// public paths after a `vercel build`. GitHub Pages and local builds never run
// this, so they keep serving the static pages.

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function moveSlugDirs(fromBase, toBase) {
  if (!fs.existsSync(fromBase)) return 0;
  let moved = 0;
  for (const entry of fs.readdirSync(fromBase, { withFileTypes: true })) {
    if (!entry.isDirectory() || !isLiveSlug(entry.name)) continue;
    const from = path.join(fromBase, entry.name);
    if (!fs.existsSync(path.join(from, 'index.html'))) continue;
    const to = path.join(toBase, entry.name);
    if (fs.existsSync(to)) throw new Error(`Refusing to overwrite ${to}`);
    fs.mkdirSync(toBase, { recursive: true });
    fs.renameSync(from, to);
    moved++;
  }
  if (fs.readdirSync(fromBase).length === 0) fs.rmdirSync(fromBase);
  return moved;
}

export function stageLivePages(distDir) {
  const counts = {};
  for (const kind of Object.keys(LIVE_PAGE_KINDS)) {
    counts[kind] = moveSlugDirs(path.join(distDir, kind), path.join(distDir, LIVE_DIR, kind));
  }
  return counts;
}

export function restoreLivePages(distDir) {
  const counts = {};
  for (const kind of Object.keys(LIVE_PAGE_KINDS)) {
    counts[kind] = moveSlugDirs(path.join(distDir, LIVE_DIR, kind), path.join(distDir, kind));
  }
  const liveRoot = path.join(distDir, LIVE_DIR);
  if (fs.existsSync(liveRoot) && fs.readdirSync(liveRoot).length === 0) fs.rmdirSync(liveRoot);
  return counts;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const distDir = path.resolve(root, 'dist');
  if (!fs.existsSync(path.join(distDir, 'index.html'))) {
    console.error('[stage-live-pages] dist/index.html not found, run the build first');
    process.exit(1);
  }
  const restore = process.argv.includes('--restore');
  const counts = restore ? restoreLivePages(distDir) : stageLivePages(distDir);
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  console.log(`[stage-live-pages] ${restore ? 'restored' : 'staged'} ${total} pages ${JSON.stringify(counts)}`);
  if (!restore && (counts.crossing === 0 || counts.city === 0)) {
    console.error('[stage-live-pages] expected prerendered crossing and city pages');
    process.exit(1);
  }
}
