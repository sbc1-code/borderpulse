import test from 'node:test';
import assert from 'node:assert/strict';
import { REPORT_CITIES } from '../src/lib/cityReports.js';
import { REPORT_CITY_LINKS } from '../src/lib/reportCityLinks.js';

test('the shell city list names every report city, and only those', () => {
  const full = Object.fromEntries(REPORT_CITIES.map((city) => [city.id, city.name]));
  const shell = Object.fromEntries(REPORT_CITY_LINKS.map((city) => [city.id, city.name]));
  assert.deepEqual(shell, full);
  assert.equal(REPORT_CITY_LINKS.length, REPORT_CITIES.length, 'no duplicates');
});
