import test from 'node:test';
import assert from 'node:assert/strict';
import { mediaKitHtml } from './lib/media-kit-html.mjs';
import { AUDIENCE, AUDIENCE_READ, OFFER, SPONSOR_EMAIL, MEDIA_KIT_PATHS, ADVERTISE_PATHS } from '../src/lib/audience.js';
import { CITIES, LISTING_PRICE_USD } from '../src/lib/sponsors.js';

const origin = 'https://borderpulse.com';
const text = (html) => html.replace(/&amp;/g, '&').replace(/&quot;/g, '"');

for (const lang of ['en', 'es']) {
  test(`media kit (${lang}) shows the same figures and offer as the advertise page`, () => {
    const page = text(mediaKitHtml(lang));
    assert.ok(page.includes(`data-read="${AUDIENCE_READ}"`));
    assert.ok(page.includes(AUDIENCE[lang].title));
    for (const stat of AUDIENCE[lang].stats) {
      assert.ok(page.includes(stat.value), `missing figure ${stat.value}`);
      assert.ok(page.includes(stat.label), `missing label ${stat.label}`);
    }
    assert.ok(page.includes(AUDIENCE[lang].growth), 'missing comparison with the previous period');
    assert.ok(page.includes(AUDIENCE[lang].split), 'missing visitor breakdown');
    assert.ok(page.includes(AUDIENCE[lang].note), 'figures must carry their sources and dates');
    for (const line of [...OFFER[lang].get, ...OFFER[lang].rules]) assert.ok(page.includes(line), line);
    for (const city of CITIES) assert.ok(page.includes(city.name), city.name);
    assert.ok(page.includes(`$${LISTING_PRICE_USD}`));
    assert.ok(page.includes(`href="mailto:${SPONSOR_EMAIL}"`));
    assert.ok(page.includes(`href="${ADVERTISE_PATHS[lang]}"`));
  });

  test(`media kit (${lang}) head: own canonical, hreflang pair, noindex, language`, () => {
    const html = mediaKitHtml(lang);
    assert.ok(html.includes(`<html lang="${lang}">`));
    assert.ok(html.includes(`<link rel="canonical" href="${origin}${MEDIA_KIT_PATHS[lang]}" />`));
    assert.ok(html.includes(`hreflang="en" href="${origin}${MEDIA_KIT_PATHS.en}"`));
    assert.ok(html.includes(`hreflang="es" href="${origin}${MEDIA_KIT_PATHS.es}"`));
    assert.ok(html.includes('<meta name="robots" content="noindex, follow" />'));
  });

  test(`media kit (${lang}) has no em dashes and no app bundle`, () => {
    const html = mediaKitHtml(lang);
    assert.ok(!html.includes('—'), 'no em dashes in copy');
    assert.ok(!/\/assets\/index-/.test(html), 'the kit is static; it must not load the app');
  });
}

test('advertise copy and media kit copy have no em dashes', () => {
  const all = JSON.stringify([AUDIENCE, OFFER]);
  assert.ok(!all.includes('—'));
});
