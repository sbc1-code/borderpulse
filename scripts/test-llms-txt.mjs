// /llms.txt and /llms-full.txt for AI answer engines. The built-file checks
// need `npm run build` first (prebuild writes both files next to the sitemap).
// Run with: node --test scripts/test-llms-txt.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { isDatedNotice } from './lib/dated-notices.mjs';
import { buildLlms, BASE } from './build-llms.mjs';

const root = new URL('..', import.meta.url).pathname;
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const FILES = ['llms.txt', 'llms-full.txt'];
// Root files the llms files may point at besides sitemap pages.
const ROOT_FILES = new Set([`${BASE}/llms-full.txt`, `${BASE}/sitemap.xml`, `${BASE}/rss.xml`]);

// Dated notices are left out of the sitemap on purpose, but each must be a real page.
function isBuiltNotice(url) {
  const slug = url.match(/\/blog\/([^/]+)\/$/)?.[1];
  return isDatedNotice(slug) && fs.existsSync(path.join(root, 'dist/blog', slug, 'index.html'));
}

function sitemapUrls() {
  const xml = read('public/sitemap.xml');
  return new Set([...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].replace(/&amp;/g, '&')));
}

const links = (text) => [...text.matchAll(/\]\((https?:\/\/[^)\s]+)\)/g)].map((m) => m[1]);

function assertShape(text, name) {
  const lines = text.split('\n');
  assert.equal(lines[0], '# BorderPulse', `${name} starts with the H1`);
  assert.equal(lines.filter((l) => /^# /.test(l)).length, 1, `${name} has one H1`);
  assert.match(lines.slice(1).find((l) => l.trim()), /^> \S/, `${name} has the summary blockquote after the H1`);
  assert.ok(lines.some((l) => /^## /.test(l)), `${name} has H2 sections`);
  assert.match(text, /^Generated at build: \d{4}-\d{2}-\d{2} \d{2}:\d{2} UTC/m, `${name} has a dated build line`);
  assert.ok(!text.includes('\u2014'), `${name} has no em dashes`);
  for (const line of lines.filter((l) => l.startsWith('- '))) {
    assert.match(line, /^- \[[^\]]+\]\(https:\/\/borderpulse\.com\/[^)]*\)(: \S.*)?$/, `${name} list line: ${line.slice(0, 80)}`);
  }
  // The fixed prose above the first section: plain claims only.
  const intro = text.slice(0, text.indexOf('\n## '));
  assert.ok(!/\bsafe(ly|ty)?\b|\bsegur[oa]s?\b/i.test(intro), `${name} intro makes no safety claim`);
  assert.match(intro, /bwt\.cbp\.gov/, `${name} names the CBP feed`);
  assert.match(intro, /every 15 minutes/, `${name} states the collector cadence`);
}

test('builder pairs translations, keeps lines on one line and drops em dashes', () => {
  const crossings = [
    { port_number: '250401', name: 'San Ysidro', state: 'CA', hours: '24 hrs/day', lanes: {} },
    { port_number: '250601', name: 'Otay Mesa', state: 'CA', hours: '24 hrs/day', lanes: {} },
  ];
  const posts = [
    { slug: 'guide-en', lang: 'en', title: 'Hours \u2014 by port', description: 'Line one\nline two', translationKey: 'k' },
    { slug: 'guide-es', lang: 'es', title: 'Horario [por cruce]', description: 'Uno', translationKey: 'k' },
    { slug: 'trip-en', lang: 'en', title: 'Day trip', description: 'Trip', tags: ['day-trips'] },
    { slug: 'notice', lang: 'en', title: 'Closure', description: 'Generic', source: 'ai-editorial' },
    { slug: 'hidden', lang: 'en', title: 'Draft', description: 'No', draft: true },
  ];
  const { llms, full } = buildLlms({ crossings, posts, generatedAt: '2026-12-04 12:00 UTC' });
  assertShape(llms, 'fixture llms.txt');
  assertShape(full, 'fixture llms-full.txt');
  assert.match(llms, /^- \[Hours - by port\]\(https:\/\/borderpulse\.com\/blog\/guide-en\/\): Line one line two\. Spanish: \[Horario \(por cruce\)\]\(https:\/\/borderpulse\.com\/blog\/guide-es\/\)$/m);
  assert.ok(!llms.includes('/blog/trip-en/') && full.includes('/blog/trip-en/'), 'day trips only in the full file');
  assert.ok(!llms.includes('/blog/notice/') && full.includes('/blog/notice/'), 'notices only in the full file');
  assert.ok(!full.includes('/blog/hidden/'), 'drafts are left out');
  assert.match(llms, /\/crossing\/san-ysidro\/.*\/cruce\/san-ysidro\//);
  assert.match(full, /\/best-time\/otay-mesa\//);
});

test('built llms files exist, ship in dist and link only to known pages', () => {
  const known = sitemapUrls();
  for (const name of FILES) {
    const publicPath = path.join(root, 'public', name);
    assert.ok(fs.existsSync(publicPath), `public/${name} exists (run npm run build first)`);
    const text = fs.readFileSync(publicPath, 'utf8');
    const distPath = path.join(root, 'dist', name);
    if (fs.existsSync(path.join(root, 'dist'))) {
      assert.ok(fs.existsSync(distPath), `dist/${name} ships with the build`);
      assert.equal(fs.readFileSync(distPath, 'utf8'), text, `dist/${name} matches public/${name}`);
    }
    assertShape(text, name);
    const found = links(text);
    assert.ok(found.length > 50, `${name} lists the site's pages (${found.length} links)`);
    const unknown = found.filter((url) => !known.has(url) && !ROOT_FILES.has(url) && !isBuiltNotice(url));
    assert.deepEqual(unknown, [], `${name} links resolve to sitemap pages`);
    for (const route of ['/crossing/', '/cruce/', '/city/', '/ciudad/', '/methodology/']) {
      assert.ok(found.some((url) => url.includes(route)), `${name} links ${route} pages`);
    }
  }
});
