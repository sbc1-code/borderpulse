import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  REPORT_CITIES, cityReportMeta, cityReportRows, reportCityById, reportCityForSlug, reportDateLabel, shortestStandard,
} from '../src/lib/cityReports.js';
import { CITIES } from '../src/lib/sponsors.js';
import { buildSlugMap } from '../src/lib/slugs.js';
import { cityReportHtml } from './lib/city-report-html.mjs';

const lane = (delay, open = 2, status = 'delay') => ({ status, delay_minutes: delay, lanes_open: open, update_time: 'At 11:00 am PST' });
const crossing = (port, name, lanes, extra = {}) => ({ port_number: port, name, port_status: 'Open', hours: '24 hrs/day', lanes, ...extra });
const tijuana = () => [
  crossing('250401', 'San Ysidro', { passenger_standard: lane(130, 5), passenger_sentri: lane(30, 15), pedestrian_standard: lane(20, 22) }),
  crossing('250601', 'Otay Mesa', { passenger_standard: lane(90, 6), passenger_ready: lane(60, 4) }),
];

test('every report city points at published crossing slugs, once', () => {
  const doc = JSON.parse(fs.readFileSync(new URL('../public/data/crossings.json', import.meta.url), 'utf8'));
  const slugs = new Set(Object.values(buildSlugMap(doc.crossings).portToSlug));
  const seen = new Set();
  for (const city of REPORT_CITIES) {
    assert.ok(city.term && city.tz, `${city.id} needs a term and timezone`);
    for (const [slug] of city.crossings) {
      assert.ok(slugs.has(slug), `${city.id}: ${slug} is not a published crossing`);
      assert.ok(!seen.has(slug), `${slug} is listed under two cities`);
      seen.add(slug);
    }
  }
  assert.equal(new Set(REPORT_CITIES.map(c => c.id)).size, REPORT_CITIES.length);
});

test('sponsor cities keep listings; added cities are report only', () => {
  for (const city of CITIES) assert.equal(reportCityById(city.id).listings, true);
  assert.equal(reportCityById('mexicali').listings, false);
  assert.equal(reportCityForSlug('calexico-west').id, 'mexicali');
  assert.equal(reportCityForSlug('roma'), null);
});

test('titles use the local word and carry no date', () => {
  assert.equal(cityReportMeta(reportCityById('tijuana'), 'es').h1, 'Garitas de Tijuana hoy: tiempos de espera');
  assert.equal(cityReportMeta(reportCityById('juarez'), 'es').h1, 'Puentes de Ciudad Juárez hoy: tiempos de espera');
  assert.equal(cityReportMeta(reportCityById('algodones'), 'es').h1, 'Garita de Los Algodones hoy: tiempo de espera');
  assert.equal(cityReportMeta(reportCityById('tijuana'), 'en').title, 'Tijuana border wait times today: San Ysidro, Otay Mesa | Border Pulse');
  for (const city of REPORT_CITIES) for (const lang of ['en', 'es']) {
    const { title, desc } = cityReportMeta(city, lang);
    assert.doesNotMatch(title, /\d{4}/);
    assert.ok(title.length <= 75, `${title} (${title.length})`);
    assert.ok(desc.length <= 200, `${desc} (${desc.length})`);
  }
});

test('rows show only reported, open lanes and never fill a gap', () => {
  const rows = cityReportRows(reportCityById('tijuana'), tijuana());
  assert.deepEqual(rows[0].lanes.map(l => [l.key, l.wait, l.lanesOpen]), [
    ['passenger_standard', 130, 5], ['passenger_sentri', 30, 15], ['pedestrian_standard', 20, 22],
  ]);
  assert.equal(rows[0].lanes[0].updateTime, 'At 11:00 am PST');
  const closedLane = cityReportRows(reportCityById('tijuana'), [
    crossing('250401', 'San Ysidro', { passenger_standard: lane(null, 0, 'Lanes Closed'), passenger_ready: lane(15, 0) }),
  ]);
  assert.deepEqual(closedLane[0].lanes, []);
  assert.equal(closedLane[1].found, false);
  const closedPort = cityReportRows(reportCityById('tijuana'), [
    crossing('250401', 'San Ysidro', { passenger_standard: lane(40, 3) }, { port_status: 'Closed' }),
  ]);
  assert.equal(closedPort[0].closed, true);
  assert.deepEqual(closedPort[0].lanes, []);
});

test('shortest standard wait needs two reports and no tie', () => {
  const city = reportCityById('tijuana');
  assert.equal(shortestStandard(cityReportRows(city, tijuana())), 'otay-mesa');
  assert.equal(shortestStandard(cityReportRows(city, tijuana().slice(0, 1))), null);
  const tie = tijuana(); tie[1].lanes.passenger_standard = lane(130, 6);
  assert.equal(shortestStandard(cityReportRows(city, tie)), null);
});

test('dated line uses the city clock and the snapshot time', () => {
  const es = reportDateLabel('2026-11-30T19:38:15.505Z', reportCityById('tijuana'), 'es');
  assert.match(es, /lunes/); assert.match(es, /30 de noviembre de 2026/); assert.match(es, /11:38/); assert.match(es, /\(hora de Tijuana\)$/);
  const central = reportDateLabel('2026-12-01T05:30:00.000Z', reportCityById('reynosa'), 'en');
  assert.match(central, /Monday, November 30, 2026/); assert.match(central, /11:30/);
  assert.equal(reportDateLabel(null, reportCityById('tijuana'), 'es'), null);
});

test('published snapshot carries the same rows, labeled as a snapshot', () => {
  const html = cityReportHtml(reportCityById('tijuana'), tijuana(), '2026-11-30T19:38:15.505Z', 'es');
  assert.match(html, /<h1>Garitas de Tijuana hoy: tiempos de espera<\/h1>/);
  assert.match(html, /Instantánea publicada/);
  assert.match(html, /href="\/cruce\/san-ysidro\/"/);
  assert.match(html, /130 min/); assert.match(html, /At 11:00 am PST/);
  assert.match(html, /datetime="2026-11-30T19:38:15.505Z"/);
  assert.match(html, /href="\/ciudad\/mexicali\/"/);
  const none = cityReportHtml(reportCityById('tijuana'), [], null, 'en');
  assert.match(none, /No wait reported by CBP in this snapshot/);
  assert.doesNotMatch(none, /undefined|null/);
});
