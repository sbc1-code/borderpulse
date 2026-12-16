// Prerendered weekday table on /best-time/<slug>/.
// Run with: node --test scripts/test-best-time-html.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { weekdayRows, bestTimeTableHtml, hourLabel } from './lib/best-time-html.mjs';
import { planningLinks } from '../src/lib/planningLinks.js';

test('crossing options only use supported routes and preserve the comparison order', () => {
  const port = { name: 'Otay Mesa', lanes: { pedestrian_standard: { status: 'N/A' } } };
  const others = { 'san-ysidro': { name: 'San Ysidro' } };
  const links = lang => planningLinks(port, 'otay-mesa', others, lang);
  assert.deepEqual(links('en').map(link => link.path), ['/city/tijuana/', '/compare/san-ysidro-vs-otay-mesa/']);
  assert.equal(links('es')[0].path, '/ciudad/tijuana/');
  assert.equal(links('es')[0].label, 'Garitas de Tijuana hoy');
  assert.match(links('es')[1].label, /Otay Mesa y San Ysidro/);
  port.lanes.pedestrian_standard.status = 'Delay';
  assert.ok(links('en').some(link => link.path === '/walk-or-drive/otay-mesa/'));
  assert.deepEqual(planningLinks({ name: 'Other' }, 'other', {}), []);
});

const open24 = { name: 'Test Port', hours: '24 hrs/day' };
const cell = (day, hour, median, samples = 6) => ({ day, hour, median, samples, window_hours: 0, raw_samples: samples });

test('hour labels', () => {
  assert.equal(hourLabel(0), '12 AM');
  assert.equal(hourLabel(13), '1 PM');
  assert.equal(hourLabel(12), '12 PM');
});

test('lightest and heaviest come from eligible cells only', () => {
  const agg = { lookback_days: 30, sample_count: 40, overall_median: 50, by_hour: [
    cell(1, 3, 10), cell(1, 17, 120), cell(1, 4, 1, 2), cell(1, 18, 300, 4), cell(2, 9, 40),
  ] };
  const rows = weekdayRows(open24, agg);
  assert.deepEqual(rows.map((r) => r.dayName), ['Monday', 'Tuesday']);
  assert.equal(rows[0].lightest.hour, 3, 'a 2-sample cell is not a recommendation');
  assert.equal(rows[0].heaviest.hour, 17, 'a 4-sample cell is left out too');
  const html = bestTimeTableHtml(open24, agg);
  assert.match(html, /<th scope="row">Monday<\/th><td>3 AM \(median 10 min\)<\/td><td>5 PM \(median 120 min\)<\/td>/);
  assert.match(html, /not a forecast/);
  assert.match(html, /median wait at Test Port was 50 min/);
  assert.doesNotMatch(html, /—/);
});

test('no eligible data says so instead of inventing a table', () => {
  const html = bestTimeTableHtml(open24, { lookback_days: 30, by_hour: [cell(0, 1, 5, 1)] });
  assert.doesNotMatch(html, /<table/);
  assert.match(html, /Not enough CBP reports/);
  assert.match(bestTimeTableHtml(open24, null), /Not enough CBP reports/);
});

test('Spanish table for /cruce/ pages', () => {
  const agg = { lookback_days: 30, sample_count: 40, overall_median: 50, by_hour: [cell(1, 3, 10), cell(1, 17, 120)] };
  const html = bestTimeTableHtml(open24, agg, { lang: 'es', name: 'la garita de prueba' });
  assert.match(html, /<th scope="row">Lunes<\/th><td>3 AM \(mediana 10 min\)<\/td><td>5 PM \(mediana 120 min\)<\/td>/);
  assert.match(html, /no un pronóstico/);
  assert.match(html, /espera mediana en la garita de prueba fue de 50 min/);
  assert.doesNotMatch(html, /—|Monday|median /);
});
