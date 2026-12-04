import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cbpClock } from '../src/lib/cbpClock.js';
import { reportTimeLabel } from '../src/lib/trustState.js';

test('Spanish pages show the CBP clock in Spanish words, same hour and zone', () => {
  assert.equal(cbpClock('At 5:00 pm PST', 'es'), '5:00 p. m. PST');
  assert.equal(cbpClock('At 11:00 am CST', 'es'), '11:00 a. m. CST');
  assert.equal(cbpClock('At 09:30 am MDT', 'es'), '9:30 a. m. MDT');
  assert.equal(cbpClock('1:00 PM PDT', 'es'), '1:00 p. m. PDT');
  assert.equal(cbpClock('At Noon CST', 'es'), '12:00 p. m. CST');
  assert.equal(cbpClock('At Midnight', 'es'), '12:00 a. m.');
});

test('English pages and unreadable clocks keep CBP text exactly', () => {
  assert.equal(cbpClock('At 5:00 pm PST', 'en'), 'At 5:00 pm PST');
  assert.equal(cbpClock('Update Pending', 'es'), 'Update Pending');
  assert.equal(cbpClock('', 'es'), '');
  assert.equal(cbpClock(null, 'es'), null);
});

test('report time label uses the Spanish clock on Spanish pages only', () => {
  assert.equal(reportTimeLabel('At 5:00 pm PST', 'es'), 'Reporte CBP: 5:00 p. m. PST');
  assert.equal(reportTimeLabel('At 5:00 pm PST', 'en'), 'CBP reported: At 5:00 pm PST');
});
