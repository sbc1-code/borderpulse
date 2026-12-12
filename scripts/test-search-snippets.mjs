// Search result titles and descriptions stay short enough to show whole:
// titles up to 60 characters with the brand suffix, descriptions up to 160.
// Covers the home pages, about, best-time index, atlas, city reports, widget
// guide, Lane Flip Watch and legal pages. Crossing pages and the prescription
// guides are held by scripts/test-frozen-search-snippets.mjs until 2026-12-28;
// blog posts take their title from each post's frontmatter.
// Run with: node --test scripts/test-search-snippets.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { BRAND_SUFFIX, DESCRIPTION_MAX, TITLE_MAX, fitDescription, fitTitle } from '../src/lib/searchSnippet.js';
import { ENGLISH_HOME, SPANISH_HOME } from '../src/lib/homeMeta.js';
import { ABOUT_META, ATLAS_META, bestTimeIndexMeta } from '../src/lib/pageMeta.js';
import { REPORT_CITIES, cityReportMeta } from '../src/lib/cityReports.js';
import { WIDGET_META } from '../src/lib/embedWidget.js';
import { detailDescription, detailTitle, indexDescription, indexTitle } from '../src/lib/laneFlipCopy.js';
import { LEGAL_PAGES } from '../src/lib/legalPages.js';
import { bestTimeTitle, compareTitle, walkOrDriveTitle } from '../src/lib/detailTitles.js';
import { COMPARE_PAIRS } from '../src/lib/comparePairs.js';
import { buildSlugMap } from '../src/lib/slugs.js';

const len = (text) => [...text].length;
const fits = (label, { title, desc }) => {
  assert.ok(len(title) <= TITLE_MAX, `${label} title is ${len(title)}: ${title}`);
  assert.ok(len(desc) <= DESCRIPTION_MAX, `${label} description is ${len(desc)}: ${desc}`);
  assert.ok(len(desc) >= 70, `${label} description is too thin to help: ${desc}`);
};

test('fitTitle keeps the brand when it fits, drops it before the meaning', () => {
  assert.equal(fitTitle(['Short']), `Short${BRAND_SUFFIX}`);
  const long = 'x'.repeat(50);
  assert.equal(fitTitle([long]), long);
  assert.equal(fitTitle([long, 'Shorter']), long, 'a fitting first choice wins over a shorter second');
  assert.equal(fitTitle(['y'.repeat(70), 'Second']), `Second${BRAND_SUFFIX}`);
  assert.equal(fitDescription(['z'.repeat(200), 'fits']), 'fits');
  assert.equal(fitDescription(['z'.repeat(200)]), 'z'.repeat(200), 'the last candidate always stands');
});

test('home, about, best time and atlas fit a search result', () => {
  fits('home', { title: ENGLISH_HOME.title, desc: ENGLISH_HOME.description });
  fits('es home', { title: SPANISH_HOME.title, desc: SPANISH_HOME.description });
  for (const lang of ['en', 'es']) {
    fits(`about ${lang}`, { title: ABOUT_META[lang].title, desc: ABOUT_META[lang].description });
    fits(`atlas ${lang}`, { title: ATLAS_META[lang].title, desc: ATLAS_META[lang].description });
    for (const count of [0, 9, 42, 120]) {
      const meta = bestTimeIndexMeta(lang, count);
      fits(`best time ${lang} ${count}`, { title: meta.title, desc: meta.description });
    }
  }
});

test('the HTML shell carries the same home title and description', () => {
  const shell = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.ok(shell.includes(`<title>${ENGLISH_HOME.title}</title>`), 'index.html <title>');
  assert.ok(shell.includes(`<meta name="description" content="${ENGLISH_HOME.description}" />`), 'index.html description');
});

test('every city report fits in English and Spanish', () => {
  for (const city of REPORT_CITIES) {
    for (const lang of ['en', 'es']) fits(`${city.id} ${lang}`, cityReportMeta(city, lang));
  }
});

test('widget guide and Lane Flip Watch fit', () => {
  for (const lang of ['en', 'es']) {
    fits(`widget ${lang}`, WIDGET_META[lang]);
    fits(`lane flip index ${lang}`, { title: indexTitle(lang), desc: indexDescription(lang) });
  }
  const { crossings } = JSON.parse(fs.readFileSync(new URL('../public/data/crossings.json', import.meta.url), 'utf8'));
  for (const c of crossings) {
    for (const lang of ['en', 'es']) fits(`lane flip ${c.name} ${lang}`, { title: detailTitle(c.name, lang), desc: detailDescription(c.name, lang) });
  }
});

test('best-time, compare and walk-or-drive titles fit (2026-12-11)', () => {
  const { crossings } = JSON.parse(fs.readFileSync(new URL('../public/data/crossings.json', import.meta.url), 'utf8'));
  const { portToSlug } = buildSlugMap(crossings);
  const bySlug = Object.fromEntries(crossings.map(c => [portToSlug[c.port_number], c]));
  const short = (label, title) => assert.ok(len(title) <= TITLE_MAX, `${label} title is ${len(title)}: ${title}`);
  for (const lang of ['en', 'es']) {
    for (const c of crossings) {
      short(`best time ${c.name} ${lang}`, bestTimeTitle(c.name, lang));
      short(`walk or drive ${c.name} ${lang}`, walkOrDriveTitle(c.name, lang));
    }
    for (const [a, b] of COMPARE_PAIRS) {
      if (bySlug[a] && bySlug[b]) short(`compare ${a} ${b} ${lang}`, compareTitle(bySlug[a].name, bySlug[b].name, lang));
    }
  }
});

test('legal pages fit', () => {
  for (const [key, page] of Object.entries(LEGAL_PAGES)) {
    for (const lang of ['en', 'es']) fits(`${key} ${lang}`, { title: page[lang].title, desc: page[lang].description });
  }
});

test('Fort Hancock uses the bridge name searchers use (2026-12-04)', async () => {
  const { crossingSearchTitle, crossingSearchHeading } = await import('../src/lib/crossingSeo.js');
  const fortHancock = { port_number: 'l24501', name: 'Fort Hancock', port_name: 'Fort Hancock', crossing_name: 'Fort Hancock' };
  assert.equal(crossingSearchTitle(fortHancock, 'en'), 'Fort Hancock-El Porvenir Bridge wait times today | Border Pulse');
  assert.equal(crossingSearchTitle(fortHancock, 'es'), 'Tiempos de espera en el puente Fort Hancock-El Porvenir hoy | Border Pulse');
  assert.equal(crossingSearchHeading(fortHancock, 'es'), 'Tiempos de espera en el puente Fort Hancock-El Porvenir');
});
