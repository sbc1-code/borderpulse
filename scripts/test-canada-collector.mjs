import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createCanadaPayload, createCbpPayload, MIN_CANADA_CROSSINGS } from './fetch-cbp.mjs';
import { dayFile, CANADA_SOURCE, ARCHIVE_DIR } from './build-wait-archive.mjs';

const feed = JSON.parse(fs.readFileSync(new URL('./fixtures/cbp-bwtpublicmod-2026-11-02.json', import.meta.url), 'utf8'));

test('Canadian-border rows become their own snapshot, one per port', () => {
  const canada = createCanadaPayload(feed, { fetchedAt: '2026-11-02T18:00:00.000Z' });
  assert.equal(canada.border, 'Canadian Border');
  assert.equal(canada.count, 30);
  const ids = canada.crossings.map((c) => c.port_number);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(canada.crossings.every((c) => c.border === 'Canadian Border'));
  assert.ok(canada.crossings.every((c) => /^[A-Z]{2}$/.test(c.state)), 'every northern port maps to a state');
  const peaceArch = canada.crossings.find((c) => c.name === 'Blaine - Peace Arch');
  assert.equal(peaceArch.state, 'WA');
  assert.ok(peaceArch.lanes.passenger_standard);
});

test('the Mexican snapshot is unchanged by the northern rows', () => {
  const mexico = createCbpPayload(feed);
  assert.ok(mexico.crossings.every((c) => c.border === 'Mexican Border'));
});

test('a collapsed northern feed is refused, not written', () => {
  const few = feed.filter((p) => p.border === 'Canadian Border').slice(0, MIN_CANADA_CROSSINGS - 1);
  assert.throws(() => createCanadaPayload(few), /Refusing to write the Canada snapshot/);
});

test('the northern archive lives in its own directory', () => {
  assert.equal(dayFile('2026-12-30'), `${ARCHIVE_DIR}/2026/12/2026-12-30.csv`);
  assert.equal(dayFile('2026-12-30', CANADA_SOURCE.archiveDir), 'data/archive-canada/2026/12/2026-12-30.csv');
  assert.equal(CANADA_SOURCE.dataFile, 'data/canada/crossings.json');
  assert.ok(!CANADA_SOURCE.dataFile.startsWith('public/'), 'not shipped in the site bundle');
});
