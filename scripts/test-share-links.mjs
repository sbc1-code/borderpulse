import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  cleanSlug, facebookHref, isPreviewBot, shareArrival, shareBucket, shareDestination, shareLink, whatsappHref,
} from '../src/lib/shareLink.js';
import { arrivalFromLocation } from '../src/lib/shareArrival.js';
import { cardSvg, previewHtml, shareSummary } from '../api/_share/card.js';
import handler, { fontFilesExist } from '../api/share.js';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const NOW = Date.UTC(2026, 11, 2, 1, 30);
const B = shareBucket(NOW);

const crossing = {
  port_number: '250401',
  name: 'San Ysidro',
  port_status: 'Open',
  lanes: {
    passenger_standard: { status: 'delay', delay_minutes: 45, lanes_open: 20, update_time: 'At 5:00 pm PST' },
    passenger_ready: { status: 'delay', delay_minutes: 30, lanes_open: 6, update_time: 'At 5:00 pm PST' },
    passenger_sentri: { status: 'no delay', delay_minutes: 5, lanes_open: 4, update_time: 'At 5:00 pm PST' },
    pedestrian_standard: { status: 'Lanes Closed', delay_minutes: null, lanes_open: null, update_time: null },
  },
};
const feed = { crossings: [crossing] };

function mockRes() {
  return {
    headers: {}, statusCode: null, body: undefined,
    status(code) { this.statusCode = code; return this; },
    setHeader(k, v) { this.headers[k] = v; },
    end(b) { this.body = b; },
  };
}

async function call(query, ua, fetchImpl) {
  const realFetch = globalThis.fetch;
  const fetched = [];
  globalThis.fetch = async (url, opts) => { fetched.push(String(url)); return fetchImpl(url, opts); };
  try {
    const res = mockRes();
    await handler({ method: 'GET', query, url: '/api/share', headers: { host: 'borderpulse.com', 'user-agent': ua } }, res);
    return { res, fetched };
  } finally {
    globalThis.fetch = realFetch;
  }
}
const okFeed = async () => ({ ok: true, json: async () => feed });

test('share links carry slug, 15-minute bucket, lane, language and channel', () => {
  assert.equal(shareLink({ slug: 'san-ysidro', channel: 'whatsapp', now: NOW }), `https://borderpulse.com/s/san-ysidro/${B}?src=whatsapp`);
  assert.equal(
    shareLink({ slug: 'san-ysidro', lane: 'passenger_ready', language: 'es', channel: 'facebook', now: NOW }),
    `https://borderpulse.com/s/san-ysidro/${B}?lane=passenger_ready&lang=es&src=facebook`,
  );
  assert.equal(shareLink({ slug: 'x', lane: 'bogus', channel: 'evil', now: NOW }), `https://borderpulse.com/s/x/${B}?src=link`);
  assert.equal(shareLink({ slug: '../etc', now: NOW }), 'https://borderpulse.com/');
  assert.notEqual(shareBucket(NOW), shareBucket(NOW + 15 * 60 * 1000), 'a later share gets a new preview URL');
  assert.equal(shareBucket(NOW), shareBucket(NOW + 60 * 1000));
  assert.equal(cleanSlug('San-Ysidro'), 'san-ysidro');
  assert.equal(cleanSlug('a b'), null);
});

test('destinations land on the crossing page with UTM tags', () => {
  assert.equal(
    shareDestination({ slug: 'san-ysidro', channel: 'whatsapp' }),
    'https://borderpulse.com/crossing/san-ysidro/?utm_source=whatsapp&utm_medium=share&utm_campaign=crossing-wait',
  );
  assert.equal(
    shareDestination({ slug: 'san-ysidro', lane: 'passenger_sentri', language: 'es', channel: 'alert' }),
    'https://borderpulse.com/cruce/san-ysidro/?lane=passenger_sentri&utm_source=alert&utm_medium=share&utm_campaign=crossing-wait',
  );
});

test('WhatsApp and Facebook hrefs encode text and link', () => {
  assert.equal(whatsappHref('A: 5 min', 'https://x/s'), `https://wa.me/?text=${encodeURIComponent('A: 5 min\nhttps://x/s')}`);
  assert.equal(facebookHref('https://x/s?a=1&b=2'), 'https://www.facebook.com/sharer/sharer.php?u=https%3A%2F%2Fx%2Fs%3Fa%3D1%26b%3D2');
});

test('preview bots are told apart from people', () => {
  for (const ua of ['WhatsApp/2.23.20.0 A', 'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)', 'TelegramBot (like TwitterBot)', 'Twitterbot/1.0', 'Slackbot-LinkExpanding 1.0', 'Mozilla/5.0 (compatible; Discordbot/2.0)']) {
    assert.equal(isPreviewBot(ua), true, ua);
  }
  for (const ua of ['Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 [FBAN/FBIOS;FBAV/440.0]', 'Mozilla/5.0 (Linux; Android 14) Chrome/120 Mobile Safari/537.36', 'Mozilla/5.0 (compatible; Googlebot/2.1)', '']) {
    assert.equal(isPreviewBot(ua), false, ua);
  }
});

test('share arrivals are read from the landing URL', () => {
  assert.equal(shareArrival('?utm_source=whatsapp&utm_medium=share&utm_campaign=crossing-wait'), 'whatsapp');
  assert.equal(shareArrival('?utm_source=whatsapp&utm_medium=cpc&utm_campaign=crossing-wait'), null);
  assert.equal(shareArrival(''), null);
  assert.deepEqual(
    arrivalFromLocation({ pathname: '/cruce/san-ysidro/', search: '?lane=passenger_ready&utm_source=facebook&utm_medium=share&utm_campaign=crossing-wait' }),
    { slug: 'san-ysidro', source: 'facebook' },
  );
  assert.deepEqual(arrivalFromLocation({ pathname: '/', search: '?utm_source=odd&utm_medium=share&utm_campaign=crossing-wait' }), { source: 'link' });
});

test('preview text uses the viewed lane, other lanes and the CBP clock', () => {
  const en = shareSummary(crossing, 'passenger_standard', 'en');
  assert.equal(en.title, 'San Ysidro: 45 min wait (Standard passenger)');
  assert.equal(en.description, 'Ready Lane 30 min · SENTRI 5 min. CBP report: 5:00 pm PST. Check the current wait on BorderPulse.');
  const es = shareSummary(crossing, 'passenger_sentri', 'es');
  assert.equal(es.title, 'San Ysidro: 5 min de espera (SENTRI)');
  const closed = shareSummary(crossing, 'pedestrian_standard', 'en');
  assert.equal(closed.wait, null, 'a closed lane never shows a number');
  assert.equal(closed.title, 'San Ysidro: border wait times');
  assert.match(cardSvg(closed, 'en'), /No current report for this lane/);
});

test('preview page escapes text and redirects people who reach it', () => {
  const summary = { ...shareSummary(crossing, 'passenger_standard', 'en'), title: '<b>"x"</b>' };
  const html = previewHtml({ summary, shareUrl: 'https://borderpulse.com/s/a/b?src=copy', imageUrl: 'https://i', destination: 'https://d/</script>', canonical: 'https://c' });
  assert.ok(!html.includes('<b>'));
  assert.match(html, /&lt;b&gt;&quot;x&quot;&lt;\/b&gt;/);
  assert.ok(!html.includes('</script>"'), 'destination cannot close the script');
  assert.match(html, /<meta name="robots" content="noindex">/);
});

test('a person opening a share link is redirected without any data fetch', async () => {
  const { res, fetched } = await call({ slug: 'san-ysidro', v: B, lane: 'passenger_ready', src: 'whatsapp' }, 'Mozilla/5.0 (iPhone)', okFeed);
  assert.equal(res.statusCode, 302);
  assert.equal(res.headers.Location, 'https://borderpulse.com/crossing/san-ysidro/?lane=passenger_ready&utm_source=whatsapp&utm_medium=share&utm_campaign=crossing-wait');
  assert.deepEqual(fetched, []);
});

test('a link-preview bot gets live title, description and card image', async () => {
  const { res, fetched } = await call({ slug: 'san-ysidro', v: B, lang: 'es', src: 'whatsapp' }, 'WhatsApp/2.23.20.0 A', okFeed);
  assert.equal(res.statusCode, 200);
  assert.equal(fetched[0], 'https://borderpulse.com/api/public/crossings');
  assert.match(res.body, /<meta property="og:title" content="San Ysidro: 45 min de espera \(Auto estándar\)">/);
  assert.match(res.body, new RegExp(`<meta property="og:image" content="https://borderpulse.com/s/san-ysidro/${B}/card.png\\?lang=es">`));
  assert.match(res.body, new RegExp(`<meta property="og:url" content="https://borderpulse.com/s/san-ysidro/${B}\\?lang=es&amp;src=whatsapp">`));
  assert.equal(res.headers['Cache-Control'], 'no-store');
});

test('the bundled snapshot is used when the live endpoint fails', async () => {
  const { res, fetched } = await call({ slug: 'san-ysidro', v: B }, 'facebookexternalhit/1.1', async (url) => (
    String(url).includes('/api/public/') ? { ok: false } : { ok: true, json: async () => feed }
  ));
  assert.equal(res.statusCode, 200);
  assert.deepEqual(fetched, ['https://borderpulse.com/api/public/crossings', 'https://borderpulse.com/data/crossings.json']);
});

test('the card renders a PNG with the bundled font and is cached per URL', async () => {
  assert.ok(fontFilesExist(), 'font files ship next to the function');
  const { res } = await call({ slug: 'san-ysidro', v: B, card: '1' }, 'WhatsApp/2', okFeed);
  assert.equal(res.statusCode, 200);
  assert.equal(res.headers['Content-Type'], 'image/png');
  assert.ok(Buffer.isBuffer(res.body) && res.body.length > 5_000);
  assert.deepEqual([...res.body.subarray(1, 4)].map((c) => String.fromCharCode(c)).join(''), 'PNG');
  assert.match(res.headers['Vercel-CDN-Cache-Control'], /s-maxage=900/);
});

test('with no data the card falls back to the static daily card', async () => {
  const { res } = await call({ slug: 'san-ysidro', v: B, card: '1', lang: 'es' }, 'WhatsApp/2', async () => ({ ok: false }));
  assert.equal(res.statusCode, 302);
  assert.equal(res.headers.Location, 'https://borderpulse.com/og/cruce/san-ysidro.png');
});

test('vercel.json routes /s/ links to the function and ships its fonts', () => {
  const v = JSON.parse(fs.readFileSync(path.join(root, 'vercel.json'), 'utf8'));
  const sources = v.rewrites.map((r) => r.source);
  assert.ok(sources.indexOf('/s/:slug/:v/card.png') < sources.indexOf('/s/:slug/:v'), 'card route matches first');
  assert.equal(v.functions['api/share.js'].includeFiles, 'api/_share/*.otf');
  const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  assert.ok(pkg.dependencies['@resvg/resvg-js'], 'the renderer is a runtime dependency of the function');
});
