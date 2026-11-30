import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  buildEmbedSnippet, destinationUrl, embedPath, sizesFor, widgetClickUrl, cityWidgetHeight,
} from '../src/lib/embedWidget.js';
import { CITIES } from '../src/lib/sponsors.js';

test('crossing snippet pairs the iframe with a plain attribution link', () => {
  const code = buildEmbedSnippet({ kind: 'crossing', id: 'san-ysidro', label: 'San Ysidro', size: sizesFor('crossing')[0] });
  assert.match(code, /<iframe src="https:\/\/borderpulse\.com\/embed\/san-ysidro" title="San Ysidro wait time" width="320" height="180"/);
  assert.match(code, /<a href="https:\/\/borderpulse\.com\/crossing\/san-ysidro\/">San Ysidro border wait times<\/a> by Border Pulse/);
  assert.doesNotMatch(code, /<script/i);
  // The host-page link stays clean: no tracking parameters on the backlink.
  assert.doesNotMatch(code.split('\n')[1], /utm_/);
});

test('Spanish widgets credit the Spanish pages', () => {
  const code = buildEmbedSnippet({ kind: 'crossing', id: 'otay-mesa', label: 'Otay Mesa', lang: 'es', theme: 'dark', size: sizesFor('crossing')[0] });
  assert.match(code, /\/embed\/otay-mesa\?theme=dark&amp;lang=es"/);
  assert.match(code, /href="https:\/\/borderpulse\.com\/cruce\/otay-mesa\/">Tiempos de espera en Otay Mesa<\/a> por Border Pulse/);
  assert.equal(destinationUrl({ kind: 'city', id: 'juarez', lang: 'es' }), 'https://borderpulse.com/ciudad/juarez/');
});

test('city widget lives under /embed/city and credits the city page', () => {
  assert.equal(embedPath({ kind: 'city', id: 'tijuana' }), '/embed/city/tijuana');
  const juarez = CITIES.find((c) => c.id === 'juarez');
  const [sm] = sizesFor('city', juarez.crossings.length);
  assert.equal(sm.h, cityWidgetHeight(juarez.crossings.length));
  const code = buildEmbedSnippet({ kind: 'city', id: 'juarez', label: juarez.name, size: sm });
  assert.match(code, /href="https:\/\/borderpulse\.com\/city\/juarez\/">Ciudad Juárez border wait times<\/a>/);
});

test('labels are escaped and responsive width is 100%', () => {
  const wide = sizesFor('crossing').find((s) => s.id === 'wide');
  const code = buildEmbedSnippet({ kind: 'crossing', id: 'x', label: 'A <b>"B"</b>', size: wide });
  assert.match(code, /width="100%"/);
  assert.doesNotMatch(code, /<b>/);
  assert.match(code, /A &lt;b&gt;&quot;B&quot;&lt;\/b&gt;/);
});

test('in-widget clicks are tagged as widget traffic', () => {
  const u = new URL(widgetClickUrl(destinationUrl({ kind: 'crossing', id: 'san-ysidro' })));
  assert.equal(u.pathname, '/crossing/san-ysidro/');
  assert.equal(u.searchParams.get('utm_source'), 'widget');
  assert.equal(u.searchParams.get('utm_medium'), 'embed');
});
