import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  REPORT_CITIES, cityBestHours, cityReportMeta, cityReportRows, formatHourLabel, reportCityById, reportCityForSlug,
  reportDateLabel, shortestStandard, shortestSummary, weekdayPlural, crossingName,
} from '../src/lib/cityReports.js';
import { CITIES } from '../src/lib/sponsors.js';
import { buildSlugMap } from '../src/lib/slugs.js';
import { cityReportHtml } from './lib/city-report-html.mjs';
import { cameraSourceFor } from '../src/lib/cameras.js';
import { hasCameras } from '../src/lib/cameraPorts.js';
import { bridgeCameraGuide } from '../src/lib/cityShortcuts.js';
import { waitComparison } from '../src/lib/crossingDirectory.js';

test('city shortcuts describe the right comparisons and link to the matching camera guides', () => {
  for (const lang of ['en', 'es']) {
    for (const [id, names] of [['tijuana', ['Otay', 'San Ysidro']], ['nogales', ['DeConcini', 'Mariposa', 'Morley']]]) {
      const city = reportCityById(id);
      const html = cityReportHtml(city, [], null, lang);
      for (const name of names) {
        assert.ok(waitComparison(id, lang).includes(name));
        assert.ok(cityReportMeta(city, lang).intro.includes(name));
        assert.ok(html.includes(name));
      }
    }
    assert.equal(bridgeCameraGuide('tijuana', lang), null);
    for (const [id, name] of [['juarez', 'Juárez'], ['nogales', 'Nogales'], ['reynosa', 'Reynosa'], ['nuevo-laredo', 'Laredo'], ['piedras-negras', 'Eagle Pass']]) {
      const guide = bridgeCameraGuide(id, lang);
      assert.ok(guide.label.includes(name));
      const slug = guide.href.split('/')[2];
      const source = fs.readFileSync(new URL(`../src/content/blog/${slug}.mdx`, import.meta.url), 'utf8');
      assert.ok(source.includes(`lang: ${lang}\n`) && source.includes(`slug: ${slug}\n`));
      assert.ok(cityReportHtml(reportCityById(id), [], null, lang).includes(`href="${guide.href}"`));
    }
  }
  assert.equal(bridgeCameraGuide(undefined, 'en'), null);
  assert.equal(waitComparison('mexicali', 'es'), null);
});

const lane = (delay, open = 2, status = 'delay') => ({ status, delay_minutes: delay, lanes_open: open, update_time: 'At 11:00 am PST' });
const crossing = (port, name, lanes, extra = {}) => ({ port_number: port, name, port_status: 'Open', hours: '24 hrs/day', lanes, ...extra });
const tijuana = () => [
  crossing('250401', 'San Ysidro', { passenger_standard: lane(130, 5), passenger_sentri: lane(30, 15), pedestrian_standard: lane(20, 22) }),
  crossing('250601', 'Otay Mesa', { passenger_standard: lane(90, 6), passenger_ready: lane(60, 4) }),
];

test('both built homepages visibly link the comparison reports and camera guides', () => {
  if (!fs.existsSync('dist/index.html')) return;
  for (const lang of ['en', 'es']) {
    const es = lang === 'es';
    const page = fs.readFileSync(es ? 'dist/es/index.html' : 'dist/index.html', 'utf8');
    const nav = page.match(/<nav data-prerender="home-navigation"[^>]*>([\s\S]*?)<\/nav>/)?.[1];
    assert.ok(nav, lang);
    for (const id of ['tijuana', 'nogales']) {
      assert.ok(nav.includes(`href="/${es ? 'ciudad' : 'city'}/${id}/"`));
      assert.ok(nav.includes(waitComparison(id, lang)));
    }
    for (const id of ['piedras-negras', 'nuevo-laredo']) {
      const guide = bridgeCameraGuide(id, lang);
      assert.ok(nav.includes(`href="${guide.href}">${guide.label}</a>`));
      assert.ok(fs.existsSync(`dist${guide.href}index.html`));
    }
  }
});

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
  assert.equal(cityReportMeta(reportCityById('tijuana'), 'en').title, 'Tijuana border wait times today: San Ysidro, Otay Mesa');
  for (const city of REPORT_CITIES) for (const lang of ['en', 'es']) {
    const { title, desc } = cityReportMeta(city, lang);
    assert.doesNotMatch(title, /\d{4}/);
    assert.ok(title.length <= 60, `${title} (${title.length})`);
    assert.ok(desc.length <= 160, `${desc} (${desc.length})`);
  }
});

test('Spanish pages use local crossing names in rows and titles', () => {
  const juarez = reportCityById('juarez');
  assert.equal(cityReportMeta(juarez, 'es').title, 'Reporte de puentes Juárez hoy: Santa Fe, Libre y Zaragoza');
  assert.equal(cityReportMeta(reportCityById('tijuana'), 'es').title, 'Reporte de garitas Tijuana hoy: San Ysidro y Otay');
  assert.match(cityReportMeta(juarez, 'es').desc, /Santa Fe, Libre, Zaragoza y Lerdo/);
  assert.equal(crossingName('el-paso-bridge-of-the-americas-bota', 'Bridge of the Americas (BOTA)', 'es'), 'Puente Libre (Córdova de las Américas)');
  assert.equal(crossingName('el-paso-bridge-of-the-americas-bota', 'Bridge of the Americas (BOTA)', 'en'), 'Bridge of the Americas (BOTA)');
  assert.equal(crossingName('san-ysidro', 'San Ysidro', 'es'), 'San Ysidro');
  const es = cityReportRows(reportCityById('tijuana'), tijuana(), 'es');
  assert.deepEqual(es.map(r => r.label), ['San Ysidro', 'Otay Mesa']);
  const en = cityReportRows(juarez, [], 'en');
  assert.equal(en[0].label, 'Paso del Norte (PDN)');
  assert.equal(cityReportRows(juarez, [], 'es')[0].label, 'Santa Fe (Paso del Norte)');
  assert.equal(cityBestHours(juarez, [], {}, new Date('2026-11-30T19:38:15.505Z'), 'es').rows[1].label, 'Puente Libre (Córdova de las Américas)');
});

test('rows link to cameras only where a crossing has them', () => {
  const rows = cityReportRows(reportCityById('tijuana'), tijuana());
  assert.equal(rows[0].cameras, true);
  const andrade = cityReportRows(reportCityById('algodones'), [crossing('250201', 'Andrade', { passenger_standard: lane(10) })]);
  assert.equal(andrade[0].cameras, false);
  assert.equal(cityReportRows(reportCityById('tijuana'), [])[0].cameras, false);
  const html = cityReportHtml(reportCityById('tijuana'), tijuana(), '2026-11-30T19:38:15.505Z', 'es');
  assert.match(html, /href="\/cruce\/san-ysidro\/#cameras"[^>]*>Ver cámaras de San Ysidro</);
});

test('summary line names the single shortest standard wait', () => {
  const rows = cityReportRows(reportCityById('tijuana'), tijuana(), 'es');
  assert.equal(shortestSummary(rows, 'otay-mesa', 'es'), 'Menor espera reportada ahora en autos, fila normal: Otay Mesa, 90 min.');
  assert.equal(shortestSummary(rows, 'otay-mesa', 'en', { past: true }), 'In this snapshot, the shortest reported standard car wait was Otay Mesa: 90 min.');
  assert.equal(shortestSummary(rows, 'nowhere', 'es'), null);
  const html = cityReportHtml(reportCityById('tijuana'), tijuana(), '2026-11-30T19:38:15.505Z', 'es');
  assert.match(html, /En esta instantánea, la menor espera reportada en autos, fila normal, fue Otay Mesa: 90 min\./);
  const tie = tijuana(); tie[1].lanes.passenger_standard = lane(130, 6);
  assert.doesNotMatch(cityReportHtml(reportCityById('tijuana'), tie, '2026-11-30T19:38:15.505Z', 'es'), /menor espera reportada en autos/);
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
  assert.match(html, /130 min/); assert.match(html, /11:00 a\. m\. PST/); assert.doesNotMatch(html, /At 11:00 am PST/);
  assert.match(html, /datetime="2026-11-30T19:38:15.505Z"/);
  assert.match(html, /href="\/ciudad\/mexicali\/"/);
  const none = cityReportHtml(reportCityById('tijuana'), [], null, 'en');
  assert.match(none, /No wait reported by CBP in this snapshot/);
  assert.doesNotMatch(none, /undefined|null/);
});

// Monday 2026-11-30 at 11:38 in Tijuana.
const MONDAY = new Date('2026-11-30T19:38:15.505Z');
const cells = (day, medians) => medians.map((median, hour) => ({ day, hour, median, samples: 12 }));
const tijuanaAggregates = () => ({
  'san-ysidro': { lookback_days: 30, by_hour: [...cells(1, Array.from({ length: 24 }, (_, h) => (h === 4 ? 15 : 60))), ...cells(2, Array(24).fill(5))] },
  'otay-mesa': { lookback_days: 30, by_hour: cells(1, Array.from({ length: 24 }, (_, h) => (h === 4 ? 2 : 30))).map(c => (c.hour === 4 ? { ...c, samples: 3 } : c)) },
});

test('best hour uses the city weekday, skips thin cells and says when data is short', () => {
  const best = cityBestHours(reportCityById('tijuana'), tijuana(), tijuanaAggregates(), MONDAY);
  assert.equal(best.day, 1);
  const bySlug = Object.fromEntries(best.rows.map(r => [r.slug, r]));
  assert.deepEqual([bySlug['san-ysidro'].hour, bySlug['san-ysidro'].median], [4, 15]);
  // Otay Mesa's 4 AM cell has only 3 samples, so the next lowest wins.
  assert.equal(bySlug['otay-mesa'].median, 30);
  assert.equal(bySlug['otay-mesa'].hour, 0);
  const missing = cityBestHours(reportCityById('tijuana'), tijuana(), {}, MONDAY);
  assert.ok(missing.rows.every(r => r.hour === null));
  assert.equal(formatHourLabel(4, 'es'), '4 a. m.');
  assert.equal(formatHourLabel(13, 'en'), '1 PM');
  assert.equal(weekdayPlural(1, 'es'), 'lunes');
});

test('published snapshot labels the best hour historical, never a forecast', () => {
  const es = cityReportHtml(reportCityById('tijuana'), tijuana(), MONDAY.toISOString(), 'es', tijuanaAggregates());
  assert.match(es, /Hora con menos fila los lunes, últimos 30 días/);
  assert.match(es, /4 a\. m\./);
  assert.match(es, /puede haber pasado y no es un pronóstico/);
  const en = cityReportHtml(reportCityById('tijuana'), tijuana(), MONDAY.toISOString(), 'en', tijuanaAggregates());
  assert.match(en, /Lightest hour on Mondays, last 30 days/);
  assert.match(en, /it is not a forecast/);
  const none = cityReportHtml(reportCityById('tijuana'), tijuana(), MONDAY.toISOString(), 'en');
  assert.doesNotMatch(none, /Lightest hour/);
});

test('the city page camera list matches cameras.js for every published crossing', () => {
  const doc = JSON.parse(fs.readFileSync(new URL('../public/data/crossings.json', import.meta.url), 'utf8'));
  const ports = (doc.crossings || doc).map(c => String(c.port_number));
  assert.ok(ports.length > 30);
  for (const port of ports) assert.equal(hasCameras(port), Boolean(cameraSourceFor(port)), port);
});

test('crossing pages link their city report with the words of its h1', async () => {
  const { cityReportName } = await import('../src/lib/reportCities.js');
  assert.equal(cityReportName(reportCityById('nogales'), 'en'), 'Nogales border wait times today');
  assert.equal(cityReportName(reportCityById('nogales'), 'es'), 'Garitas de Nogales hoy');
  assert.equal(cityReportName(reportCityById('juarez'), 'es'), 'Puentes de Ciudad Juárez hoy');
  assert.equal(cityReportName(reportCityById('mexicali'), 'en'), 'Mexicali border wait times today');
  for (const city of REPORT_CITIES) {
    assert.equal(cityReportMeta(city, 'en').h1, cityReportName(city, 'en'));
    assert.ok(cityReportMeta(city, 'es').h1.startsWith(`${cityReportName(city, 'es')}: `), city.id);
  }
  // Both links on the crossing page (header and "Plan around the wait") use it,
  // not the old "Nogales report" / "Nogales border report" words.
  const page = fs.readFileSync(new URL('../src/pages/CrossingDetail.jsx', import.meta.url), 'utf8');
  assert.match(page, /import \{[^}]*\bcityReportName\b[^}]*\} from '@\/lib\/reportCities'/);
  assert.doesNotMatch(page, /city\.name\} (border )?report`/);
  assert.equal((page.match(/\{cityReport\}/g) || []).length, 1);
  assert.match(page, /planLinks\(crossing, canonicalSlug, language\)/);
  const plan = fs.readFileSync(new URL('../src/lib/planLinks.js', import.meta.url), 'utf8');
  assert.match(plan, /title: cityReportName\(city, l\)/);
});
