import test from 'node:test';
import assert from 'node:assert/strict';
import { postedHoursText, snapshotStamp } from '../src/lib/postedHours.js';
import { snapshotHtml } from './lib/crossing-snapshot-html.mjs';

test('Spanish pages say CBP hours in Spanish, times unchanged', () => {
  assert.equal(postedHoursText('24 hrs/day', 'es'), '24 horas al día');
  assert.equal(postedHoursText('6 am-10 pm', 'es'), '6 a. m. a 10 p. m.');
  assert.equal(postedHoursText('6 am-Midnight', 'es'), '6 a. m. a medianoche');
  assert.equal(postedHoursText('10 am-6 pm', 'es'), '10 a. m. a 6 p. m.');
  assert.equal(postedHoursText('7:30 am-Noon', 'es'), '7:30 a. m. a mediodía');
});

test('English and unrecognized hours stay as CBP sent them', () => {
  assert.equal(postedHoursText('24 hrs/day', 'en'), '24 hrs/day');
  assert.equal(postedHoursText('6 am-10 pm', 'en'), '6 am-10 pm');
  const odd = 'Mon-Fri: 6 am-10 pm; Sat-Sun: 8 am-8 pm';
  assert.equal(postedHoursText(odd, 'es'), odd);
  assert.equal(postedHoursText('', 'es'), '');
  assert.equal(postedHoursText(undefined, 'es'), undefined);
});

test('snapshot time reads as a date with its zone, not a raw timestamp', () => {
  const at = '2026-12-04T21:38:46.838Z';
  assert.match(snapshotStamp(at, 'es', 'America/Denver'), /viernes, 4 de diciembre de 2026.*2:38.*MST/);
  assert.match(snapshotStamp(at, 'en', 'America/Denver'), /Friday, December 4, 2026.*2:38.*PM MST/);
  assert.equal(snapshotStamp('not a date', 'es'), null);
});

test('Spanish crossing snapshot has no English hours or raw timestamp in its text', () => {
  const at = '2026-12-04T21:38:46.838Z';
  const bota = { port_number: '240201', name: 'El Paso - Bridge of the Americas (BOTA)', state: 'TX', hours: '24 hrs/day', port_status: 'Open', lanes: { passenger_standard: { delay_minutes: 55, update_time: 'At 2:00 pm MST' } } };
  const html = snapshotHtml([bota], { '240201': 'el-paso-bridge-of-the-americas-bota' }, at, true, { lang: 'es' });
  assert.doesNotMatch(html, /hrs\/day/);
  assert.match(html, /24 horas al día/);
  assert.match(html, new RegExp(`datetime="${at.replaceAll('.', '\\.')}"`));
  assert.doesNotMatch(html, new RegExp(`>${at.replaceAll('.', '\\.')}<`));
  assert.match(html, /MST<\/time>/);
  const en = snapshotHtml([bota], { '240201': 'el-paso-bridge-of-the-americas-bota' }, at, true);
  assert.match(en, /24 hrs\/day/);
  assert.match(en, /Friday, December 4, 2026/);
});
