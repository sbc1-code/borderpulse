// Recreate the public table from completed CBP archive days. Run from the
// repository root with --write to regenerate the CSV, or without to verify.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import matter from 'gray-matter';

const archive = 'data/archive/2026';
const csv = 'public/data/san-ysidro-weekends-2026.csv';
const stories = ['san-ysidro-weekend-walk-or-drive', 'san-ysidro-a-pie-o-en-auto-fin-de-semana'];
const pairs = new Map();
// These four weekends were entirely in Pacific Standard Time (UTC-8).
for (const month of ['11', '12']) {
  for (const file of fs.readdirSync(`${archive}/${month}`).sort()) {
    if (file < '2026-11-17.csv' || file > '2026-12-15.csv') continue;
    const [header, ...rows] = fs.readFileSync(`${archive}/${month}/${file}`, 'utf8').trim().split(/\r?\n/);
    const ix = Object.fromEntries(header.split(',').map((key, index) => [key, index]));
    for (const row of rows) {
      const c = row.split(',');
      if (c[ix.canonical_port] !== '250401' || !['passenger_standard', 'pedestrian_standard'].includes(c[ix.lane])) continue;
      if (!['delay', 'no delay'].includes(c[ix.status]) || !/^\d+$/.test(c[ix.delay_minutes])) continue;
      const stamp = c[ix.fetched_at];
      const local = new Date(Date.parse(stamp) - 8 * 3600000);
      const date = local.toISOString().slice(0, 10);
      const hour = local.getUTCHours();
      if (date < '2026-11-17' || date > '2026-12-14' || ![0, 6].includes(local.getUTCDay())) continue;
      if (hour < 15 || hour >= 19 || c[ix.update_time] !== `At ${hour - 12}:00 pm PST`) continue;
      if (!pairs.has(stamp)) pairs.set(stamp, { date, hour, stamp });
      pairs.get(stamp)[c[ix.lane]] = Number(c[ix.delay_minutes]);
    }
  }
}
const hourly = new Map();
for (const stamp of [...pairs.keys()].sort()) {
  const { date, hour, passenger_standard: car, pedestrian_standard: foot } = pairs.get(stamp);
  if (car != null && foot != null) hourly.set(`${date}T${hour}`, [date, hour, car, foot, car - foot, stamp]);
}
const values = [...hourly.values()];
const output = ['date_local,hour_pst,car_standard_min,pedestrian_standard_min,car_minus_foot_min,fetched_at_utc',
  ...values.map(row => row.join(',')), ''].join('\n');
if (process.argv.includes('--write')) fs.writeFileSync(csv, output);
test('San Ysidro weekend data, bilingual examples and CSV match archived paired waits', () => {
  assert.equal(fs.readFileSync(csv, 'utf8'), output);
  assert.equal(values.length, 18);
  assert.equal(new Set(values.map(row => row[0])).size, 7);
  const gaps = values.map(row => row[4]).sort((a, b) => a - b);
  assert.equal(gaps.filter(gap => gap > 0).length, 17);
  assert.equal((gaps[8] + gaps[9]) / 2, 120);
  for (const [i, slug] of stories.entries()) {
    const { content, data } = matter(fs.readFileSync(`src/content/blog/${slug}.mdx`, 'utf8'));
    assert.equal(data.humanEdited, false);
    assert.ok(content.includes(i ? '17 de 18' : '17 of 18'));
    assert.ok(content.includes('/data/san-ysidro-weekends-2026.csv'));
    assert.ok(content.includes('/walk-or-drive/san-ysidro/'));
    for (const key of ['2026-12-05T17', '2026-12-05T18', '2026-12-13T16']) {
      const [, , car, foot] = hourly.get(key);
      assert.ok(content.includes(`| ${car} min | ${foot} min |`), key);
    }
  }
});
