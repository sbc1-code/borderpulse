import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CROSSING_GUIDES, cityGuideLinks } from '../src/lib/crossingGuides.js';
import { planLinks } from '../src/lib/planLinks.js';
import { guideCityLinks, relatedGuides } from '../src/lib/relatedGuides.js';
import { REPORT_CITIES } from '../src/lib/reportCities.js';
import { bridgeCameraGuide } from '../src/lib/cityShortcuts.js';
import { buildSlugMap } from '../src/lib/slugs.js';
import { isDatedNotice } from './lib/dated-notices.mjs';

const read = path => JSON.parse(fs.readFileSync(new URL(`../${path}`, import.meta.url), 'utf8'));
const { posts } = read('public/data/blog/index.json');
const { crossings } = read('public/data/crossings.json');
const { portToSlug } = buildSlugMap(crossings);
const bySlug = Object.fromEntries(posts.map(p => [p.slug, p]));
const guideOf = href => /^\/blog\/([^/]+)\/$/.exec(href)?.[1];

test('every linked guide exists in the language of the page', () => {
  for (const lang of ['en', 'es']) {
    const links = [
      ...crossings.flatMap(c => planLinks(c, portToSlug[c.port_number], lang).map(l => l.to)),
      ...REPORT_CITIES.flatMap(city => cityGuideLinks(city, lang).map(l => l.to)),
      ...REPORT_CITIES.map(city => bridgeCameraGuide(city.id, lang)?.href).filter(Boolean),
    ];
    for (const href of links) if (guideOf(href)) assert.equal(bySlug[guideOf(href)]?.lang, lang, href);
  }
  const slugs = new Set(Object.values(portToSlug));
  for (const slug of Object.keys(CROSSING_GUIDES)) assert.ok(slugs.has(slug), slug);
});

test('a page never lists the same link twice', () => {
  for (const c of crossings) for (const lang of ['en', 'es']) {
    const links = planLinks(c, portToSlug[c.port_number], lang).map(l => l.to);
    assert.equal(new Set(links).size, links.length, `${c.port_number} ${lang}`);
  }
});

test('related guides share a subject, a language and never go to a dated notice', () => {
  for (const post of posts) {
    const related = relatedGuides(post, posts);
    assert.equal(related.length, 5, post.slug);
    for (const p of related) assert.ok(p.lang === post.lang && p.slug !== post.slug && !isDatedNotice(p.slug));
  }
  const nogales = relatedGuides(bySlug['nogales-border-cameras'], posts).map(p => p.slug);
  assert.ok(nogales.includes('nogales-deconcini-vs-mariposa'), nogales.join());
  assert.deepEqual(guideCityLinks(bySlug['nogales-border-cameras']).map(l => l.href), ['/city/nogales/']);
  assert.deepEqual(guideCityLinks(bySlug['live-border-crossing-cameras']), [], 'a border-wide guide belongs to no city');
});

test('built pages carry the same links in their first HTML', () => {
  if (!fs.existsSync('dist/crossing')) return;
  for (const c of crossings) for (const [lang, dir] of [['en', 'crossing'], ['es', 'cruce']]) {
    const slug = portToSlug[c.port_number];
    const html = fs.readFileSync(`dist/${dir}/${slug}/index.html`, 'utf8');
    for (const { to } of planLinks(c, slug, lang)) {
      assert.ok(html.includes(`href="${to}"`), `${slug} ${to}`);
      assert.ok(fs.existsSync(`dist${to}index.html`), to);
    }
  }
  for (const post of posts) {
    const html = fs.readFileSync(`dist/blog/${post.slug}/index.html`, 'utf8');
    for (const p of relatedGuides(post, posts)) assert.ok(html.includes(`href="/blog/${p.slug}/"`), `${post.slug} ${p.slug}`);
  }
});
