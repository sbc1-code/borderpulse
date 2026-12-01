import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  waitBand,
  forecastCellKey,
  forecastCellFor,
  forecastCall,
  FORECAST_GATE_PRECISION,
  FORECAST_GATE_MIN_CALLS,
} from '../src/lib/waitForecast.js';
import {
  standardWaitFromRow,
  buildCases,
  buildCells,
  callForCell,
  backtest,
  gateDirection,
} from './build-wait-forecast.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MIN = 60_000;
const TZ = 'America/Los_Angeles';

test('wait bands are fixed and reject missing readings', () => {
  assert.equal(waitBand(0), 0);
  assert.equal(waitBand(9), 0);
  assert.equal(waitBand(10), 1);
  assert.equal(waitBand(59), 2);
  assert.equal(waitBand(60), 3);
  assert.equal(waitBand(200), 4);
  for (const v of [null, undefined, -1, NaN, '20']) assert.equal(waitBand(v), null);
});

test('cells use the port-local clock, not the viewer clock', () => {
  // 2026-11-29 is a Sunday. 01:30Z is Saturday 5:30 PM in California.
  const cell = forecastCellFor(45, TZ, new Date('2026-11-29T01:30:00Z'));
  assert.deepEqual(cell, { key: 'we-17-2', weekend: true, hour: 17, band: 2 });
  // Monday 2026-11-30 15:10Z is 7:10 AM Pacific, a weekday.
  assert.equal(forecastCellFor(5, TZ, new Date('2026-11-30T15:10:00Z')).key, 'wd-7-0');
});

test('archive rows follow the standard-lane rules', () => {
  assert.equal(standardWaitFromRow({ status: 'delay', delay_minutes: '40', port_status: 'Open' }), 40);
  assert.equal(standardWaitFromRow({ status: 'no delay', delay_minutes: '0', port_status: 'Open' }), 0);
  assert.equal(standardWaitFromRow({ status: 'Update Pending', delay_minutes: '', port_status: 'Open' }), null);
  assert.equal(standardWaitFromRow({ status: 'Lanes Closed', delay_minutes: '', port_status: 'Open' }), null);
  assert.equal(standardWaitFromRow({ status: 'delay', delay_minutes: '40', port_status: 'Closed' }), null);
  assert.equal(standardWaitFromRow({ status: 'delay', delay_minutes: '999', port_status: 'Open' }), null);
});

// A synthetic crossing: on weekday mornings at 7 AM Pacific a 20-minute line
// always becomes 50 within the hour.
function syntheticSeries(days) {
  const times = [];
  const values = [];
  for (let d = 0; d < days; d += 1) {
    const base = Date.parse('2026-11-02T15:00:00Z') + d * 86_400_000; // Mondays onward, 7 AM PST
    for (let q = 0; q < 8; q += 1) {
      times.push(base + q * 15 * MIN);
      values.push(q < 4 ? 20 : 50);
    }
  }
  return { times, values };
}

test('a consistent climb becomes a rising call, scored only on later data', () => {
  const { times, values } = syntheticSeries(28);
  const cases = buildCases(times, values, TZ);
  assert.ok(cases.t.length > 0);
  const cells = buildCells(cases);
  const call = callForCell(cells.get(forecastCellKey(false, 7, 1)));
  assert.equal(call?.direction, 'rising');
  // Nothing before the first window means nothing can be called in it.
  const empty = backtest(cases, [times[0]]);
  assert.equal(empty.rising.calls, 0);
  const later = backtest(cases, [times[0] + 14 * 86_400_000]);
  assert.ok(later.rising.calls > 0);
  assert.equal(later.rising.right, later.rising.calls);
});

test('the gate needs both enough calls and enough hits', () => {
  assert.equal(gateDirection({ calls: FORECAST_GATE_MIN_CALLS - 1, right: FORECAST_GATE_MIN_CALLS - 1, opposite: 0 }).shown, false);
  assert.equal(gateDirection({ calls: 100, right: 59, opposite: 0 }).shown, false);
  assert.equal(gateDirection({ calls: 100, right: 60, opposite: 0 }).shown, true);
});

test('the UI never shows a direction its gate did not earn', () => {
  const entry = {
    backtest: { rising: { shown: true, precision: 0.7, calls: 50 }, easing: { shown: false, precision: 0.4, calls: 30 } },
    cells: { 'wd-7-1': ['r', 0.8, 20], 'wd-8-3': ['e', 0.9, 20] },
  };
  const at7 = new Date('2026-11-30T15:10:00Z');
  const at8 = new Date('2026-11-30T16:10:00Z');
  assert.equal(forecastCall(entry, 20, TZ, at7)?.direction, 'rising');
  assert.equal(forecastCall(entry, 70, TZ, at8), null);
  assert.equal(forecastCall(entry, 5, TZ, at7), null); // different band
  assert.equal(forecastCall(null, 20, TZ, at7), null);
  assert.equal(forecastCall(entry, null, TZ, at7), null);
});

test('the published file only carries gated directions', () => {
  const file = path.join(root, 'public/data/wait-forecast.json');
  if (!fs.existsSync(file)) return;
  const doc = JSON.parse(fs.readFileSync(file, 'utf8'));
  assert.equal(typeof doc.crossings, 'object');
  for (const [slug, entry] of Object.entries(doc.crossings)) {
    for (const [key, [code, agreement, cases]] of Object.entries(entry.cells)) {
      const direction = code === 'r' ? 'rising' : 'easing';
      const gate = entry.backtest[direction];
      assert.ok(gate.shown, `${slug} ${key} shows an ungated ${direction}`);
      assert.ok(gate.precision >= FORECAST_GATE_PRECISION && gate.calls >= FORECAST_GATE_MIN_CALLS, `${slug} gate`);
      assert.ok(agreement >= 0.65 && cases >= 8, `${slug} ${key} cell below floor`);
      assert.match(key, /^w[de]-\d{1,2}-[0-4]$/);
    }
  }
});
