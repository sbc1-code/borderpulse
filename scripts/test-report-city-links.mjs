import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { REPORT_CITIES } from '../src/lib/cityReports.js';
import { REPORT_CITY_LINKS } from '../src/lib/reportCityLinks.js';

test('the shell city list names every report city, and only those', () => {
  const full = Object.fromEntries(REPORT_CITIES.map((city) => [city.id, city.name]));
  const shell = Object.fromEntries(REPORT_CITY_LINKS.map((city) => [city.id, city.name]));
  assert.deepEqual(shell, full);
  assert.equal(REPORT_CITY_LINKS.length, REPORT_CITIES.length, 'no duplicates');
});

test('the cities page lists every report city, linked in its language, and invents no wait', async () => {
  const { citiesIndexRows, CITIES_META } = await import('../src/lib/citiesIndex.js');
  for (const [lang, base] of [['en', 'city'], ['es', 'ciudad']]) {
    const rows = citiesIndexRows([], lang);
    assert.deepEqual(rows.map((row) => row.href), REPORT_CITY_LINKS.map((city) => `/${base}/${city.id}/`));
    assert.ok(rows.every((row) => row.crossings.length && row.crossings.every((c) => c.wait === null)));
    assert.ok(CITIES_META[lang].title.length <= 60);
  }
  // A crossing without a standard car report shows the lane that has one, by name.
  const feed = JSON.parse(fs.readFileSync(new URL('../public/data/crossings.json', import.meta.url), 'utf8')).crossings.map((c) => ({
    ...c, port_status: 'Open',
    lanes: { pedestrian_standard: { status: 'delay', delay_minutes: 15, lanes_open: 1, update_time: 'At 3:00 pm MST' } },
  }));
  const morley = citiesIndexRows(feed, 'en').find((city) => city.id === 'nogales').crossings.find((c) => c.slug === 'nogales-morley-gate');
  assert.equal(morley.wait, 15);
  assert.equal(morley.lane, 'On foot, standard');
});
