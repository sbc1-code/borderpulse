// Titles, meta descriptions and page headings on 15 bridge pages and the two
// prescription-medication guides are held unchanged until 2026-12-28 while a
// Search Console measurement window runs (owner instruction, 2026-11-30).
// This test fails if the code that writes them changes their output.
//
// What it pins: the templates in src/lib/crossingSeo.js, the search names,
// the camera wording, and the guides' frontmatter. What it cannot pin: CBP's
// posted hours and the 30-day quietest hour, which are data and move on their
// own; those are passed in from the fixture so data refreshes never trip it.
//
// After the window: delete this file, its fixture and its line in package.json.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import matter from 'gray-matter';
import { crossingSearchDescription, crossingSearchHeading, crossingSearchTitle } from '../src/lib/crossingSeo.js';
import { cameraSourceFor } from '../src/lib/cameras.js';

const fixture = JSON.parse(fs.readFileSync(new URL('./fixtures/frozen-search-snippets.json', import.meta.url), 'utf8'));
// One extra day so the window is closed in every US time zone before this stops guarding.
const windowOver = Date.now() > Date.parse(`${fixture.frozen_until}T00:00:00Z`) + 36 * 60 * 60 * 1000;

test('bridge pages keep their title, description and heading until the window closes', { skip: windowOver && 'measurement window is over: delete this test and its fixture' }, () => {
  assert.equal(fixture.bridges.length, 15);
  for (const bridge of fixture.bridges) {
    const kind = cameraSourceFor(bridge.input.port_number)?.kind;
    for (const lang of ['en', 'es']) {
      assert.equal(crossingSearchTitle(bridge.input, lang, kind), bridge[lang].title, `${bridge.slug} ${lang} title`);
      assert.equal(
        crossingSearchDescription(bridge.input, lang, { bestHour: fixture.best_hour_used, hasCameras: Boolean(kind) }),
        bridge[lang].description,
        `${bridge.slug} ${lang} description`,
      );
      assert.equal(crossingSearchHeading(bridge.input, lang), bridge[lang].h1, `${bridge.slug} ${lang} heading`);
    }
  }
});

test('the crossing page and the prerendered page still take those three from crossingSeo.js', { skip: windowOver && 'measurement window is over' }, () => {
  const page = fs.readFileSync(new URL('../src/pages/CrossingDetail.jsx', import.meta.url), 'utf8');
  assert.match(page, /\{crossingSearchHeading\(crossing, language\)\}\s*<\/h1>/, 'the visible h1');
  assert.match(page, /const title = crossingSearchTitle\(crossing, language, cameraKind\);/);
  assert.match(page, /const desc = crossingSearchDescription\(crossing, language, \{ bestHour: aggregate\?\.overall_best_hour \?\? null, hasCameras: Boolean\(cameraKind\) \}\);/);
  assert.equal((page.match(/<h1\b/g) || []).length, 1, 'one h1 on the page');
  const prerender = fs.readFileSync(new URL('./prerender.mjs', import.meta.url), 'utf8');
  assert.match(prerender, /const title = crossingSearchTitle\(crossing, es \? 'es' : 'en', cameraSourceFor\(crossing\.port_number\)\?\.kind\);/);
  assert.match(prerender, /const desc = crossingSearchDescription\(crossing, es \? 'es' : 'en', \{ bestHour: aggregate\?\.overall_best_hour \?\? null, hasCameras: Boolean\(cameraSourceFor\(crossing\.port_number\)\?\.kind\) \}\);/);
});

test('the prescription guides keep their title and description until the window closes', { skip: windowOver && 'measurement window is over' }, () => {
  assert.equal(fixture.guides.length, 2);
  for (const guide of fixture.guides) {
    const frontmatter = matter(fs.readFileSync(new URL(`../src/content/blog/${guide.slug}.mdx`, import.meta.url), 'utf8')).data;
    assert.equal(frontmatter.title, guide.title, `${guide.slug} title`);
    assert.equal(frontmatter.description, guide.description, `${guide.slug} description`);
    assert.equal(frontmatter.slug, guide.slug);
  }
  const post = fs.readFileSync(new URL('../src/pages/BlogPost.jsx', import.meta.url), 'utf8');
  assert.match(post, /const title = `\$\{fm\.title\} \| Border Pulse`;/, 'guide <title> template');
  assert.match(post, /const desc = fm\.description \|\| fm\.title;/, 'guide description source');
});
