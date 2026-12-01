// Build public/data/wait-forecast.json: the gated "leave now or in an hour"
// direction calls for the standard passenger lane.
//
// Method (docs/WAIT-FORECAST.md, DECISIONS.md 2026-12-01):
//   1. Rebuild each crossing's standard-lane wait at every stored fetch from
//      data/archive/ (rows are written on change, so values carry forward
//      within a UTC day; each day's first fetch restates every lane).
//   2. For every fetch with a stored reading 55-70 minutes later, record the
//      change. Bucket it by port-local weekday/weekend, port-local hour and
//      the band of the wait at the start (src/lib/waitForecast.js).
//   3. A cell calls "rising" (or "easing") when at least 65% of its past
//      cases moved up (down) by 5+ minutes, over 8+ cases.
//   4. Backtest: for each of the last four complete weeks, build cells only
//      from data before that week and score that week's calls. A crossing
//      shows a direction only if that direction was right in 60%+ of 20+
//      calls. Everything else is withheld.
//   5. The published cells use all stored history.
//
// No network, no new dependency, no secrets. Runs in prebuild; on any failure
// it writes an empty forecast so a build never breaks over this optional card.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getPortTimezone, nowInTz } from '../src/components/utils/crossingMeta.js';
import { canonicalPortNumber } from '../src/lib/portIdentity.js';
import { buildSlugMap } from '../src/lib/slugs.js';
import { crossingDisplayName } from '../src/lib/crossingNames.js';
import {
  FORECAST_HORIZON_MINUTES,
  FORECAST_MOVE_MINUTES,
  FORECAST_MIN_AGREEMENT,
  FORECAST_MIN_CELL_CASES,
  FORECAST_GATE_PRECISION,
  FORECAST_GATE_MIN_CALLS,
  WAIT_BANDS,
  waitBand,
  isWeekendDay,
  forecastCellKey,
} from '../src/lib/waitForecast.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT_FILE = 'public/data/wait-forecast.json';
const MINUTE = 60_000;
const DAY = 86_400_000;
const FUTURE_MIN = 55 * MINUTE;
const FUTURE_MAX = 70 * MINUTE;
export const BACKTEST_WEEKS = 4;

// --- archive -> per-port series ------------------------------------------------

function parseCsvLine(line) {
  const out = [];
  let cur = '';
  let quoted = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') { cur += '"'; i += 1; }
      else if (ch === '"') quoted = false;
      else cur += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') { out.push(cur); cur = ''; }
    else cur += ch;
  }
  out.push(cur);
  return out;
}

// Mirrors src/lib/standardPassengerWait.js on archive rows.
export function standardWaitFromRow({ status, delay_minutes, port_status }) {
  if ((port_status || '').trim().toLowerCase() === 'closed') return null;
  if (status === 'Update Pending' || status === 'Lanes Closed' || status === 'N/A') return null;
  if (delay_minutes === '' || delay_minutes == null) return null;
  const v = Number(delay_minutes);
  return Number.isFinite(v) && v >= 0 && v <= 360 ? v : null;
}

/**
 * Read data/archive and return { times: number[], ports: Map<canonical, (number|null)[]> }.
 * times are every stored fetch that left at least one row; values carry
 * forward within a UTC day.
 */
export function loadArchiveSeries(archiveRoot = path.join(root, 'data/archive')) {
  const index = JSON.parse(fs.readFileSync(path.join(archiveRoot, 'index.json'), 'utf8'));
  const days = Object.keys(index.days || {}).sort();
  const times = [];
  const ports = new Map();
  for (const day of days) {
    const file = path.join(root, index.days[day].file);
    if (!fs.existsSync(file)) continue;
    const lines = fs.readFileSync(file, 'utf8').split('\n');
    const header = parseCsvLine(lines[0]);
    const col = Object.fromEntries(header.map((h, i) => [h, i]));
    const byFetch = new Map();
    for (let i = 1; i < lines.length; i += 1) {
      if (!lines[i]) continue;
      const r = parseCsvLine(lines[i]);
      const fetchedAt = r[col.fetched_at];
      if (!byFetch.has(fetchedAt)) byFetch.set(fetchedAt, []);
      if (r[col.lane] !== 'passenger_standard') continue;
      byFetch.get(fetchedAt).push(r);
    }
    // New day: every lane is restated on the first fetch, so start clean.
    const last = new Map(); // raw port -> value
    for (const fetchedAt of [...byFetch.keys()].sort()) {
      const t = Date.parse(fetchedAt);
      if (!Number.isFinite(t)) continue;
      for (const r of byFetch.get(fetchedAt)) {
        last.set(r[col.port_number], standardWaitFromRow({
          status: r[col.status],
          delay_minutes: r[col.delay_minutes],
          port_status: r[col.port_status],
        }));
      }
      // Collapse raw ports onto canonical identity; the canonical number wins,
      // otherwise the first alias with a reading.
      const merged = new Map();
      for (const [raw, value] of last) {
        const canon = canonicalPortNumber(raw);
        const prev = merged.get(canon);
        if (prev === undefined || (prev.value == null && value != null) || (raw === canon && value != null)) {
          merged.set(canon, { value, raw });
        }
      }
      const idx = times.length;
      times.push(t);
      for (const [canon, { value }] of merged) {
        if (!ports.has(canon)) ports.set(canon, []);
        const arr = ports.get(canon);
        while (arr.length < idx) arr.push(null);
        arr.push(value);
      }
    }
  }
  for (const arr of ports.values()) while (arr.length < times.length) arr.push(null);
  return { times, ports };
}

// --- cases ----------------------------------------------------------------------

/**
 * One case per fetch with a reading now and one 55-70 minutes later.
 * Returns parallel arrays for speed: t, key, change.
 */
export function buildCases(times, values, timezone) {
  const out = { t: [], key: [], change: [], start: [] };
  const tzCache = new Map();
  let j = 0;
  for (let i = 0; i < times.length; i += 1) {
    const v = values[i];
    if (v == null) continue;
    const t = times[i];
    if (j < i) j = i;
    while (j < times.length && times[j] < t + FUTURE_MIN) j += 1;
    if (j >= times.length || times[j] > t + FUTURE_MAX) continue;
    const later = values[j];
    if (later == null) continue;
    let local = tzCache.get(t);
    if (!local) { local = nowInTz(timezone, new Date(t)); tzCache.set(t, local); }
    out.t.push(t);
    out.key.push(forecastCellKey(isWeekendDay(local.day), local.hour, waitBand(v)));
    out.change.push(later - v);
    out.start.push(v);
  }
  return out;
}

/** Cells from cases whose outcome was known before `before` (ms). */
export function buildCells(cases, before = Infinity) {
  const counts = new Map(); // key -> [n, up, down]
  for (let i = 0; i < cases.t.length; i += 1) {
    // The outcome is up to 70 minutes after the case starts.
    if (cases.t[i] + FUTURE_MAX >= before) continue;
    const key = cases.key[i];
    let c = counts.get(key);
    if (!c) { c = [0, 0, 0]; counts.set(key, c); }
    c[0] += 1;
    if (cases.change[i] >= FORECAST_MOVE_MINUTES) c[1] += 1;
    else if (cases.change[i] <= -FORECAST_MOVE_MINUTES) c[2] += 1;
  }
  return counts;
}

export function callForCell(c) {
  if (!c || c[0] < FORECAST_MIN_CELL_CASES) return null;
  const up = c[1] / c[0];
  const down = c[2] / c[0];
  if (up >= FORECAST_MIN_AGREEMENT) return { direction: 'rising', agreement: up, cases: c[0] };
  if (down >= FORECAST_MIN_AGREEMENT) return { direction: 'easing', agreement: down, cases: c[0] };
  return null;
}

/** Score weekly out-of-sample windows. Returns per-direction call counts and hits. */
export function backtest(cases, windowStarts, windowMs = 7 * DAY) {
  const score = {
    rising: { calls: 0, right: 0, opposite: 0 },
    easing: { calls: 0, right: 0, opposite: 0 },
    cases: 0,
    persistence_abs_error: 0,
  };
  for (const start of windowStarts) {
    const end = start + windowMs;
    const cells = buildCells(cases, start);
    for (let i = 0; i < cases.t.length; i += 1) {
      const t = cases.t[i];
      if (t < start || t >= end) continue;
      const change = cases.change[i];
      score.cases += 1;
      score.persistence_abs_error += Math.abs(change);
      const call = callForCell(cells.get(cases.key[i]));
      if (!call) continue;
      const s = score[call.direction];
      s.calls += 1;
      if (call.direction === 'rising') {
        if (change >= FORECAST_MOVE_MINUTES) s.right += 1;
        else if (change <= -FORECAST_MOVE_MINUTES) s.opposite += 1;
      } else if (change <= -FORECAST_MOVE_MINUTES) s.right += 1;
      else if (change >= FORECAST_MOVE_MINUTES) s.opposite += 1;
    }
  }
  return score;
}

export function gateDirection(s) {
  const precision = s.calls ? s.right / s.calls : null;
  return {
    calls: s.calls,
    right: s.right,
    precision: precision == null ? null : Math.round(precision * 1000) / 1000,
    opposite_rate: s.calls ? Math.round((s.opposite / s.calls) * 1000) / 1000 : null,
    shown: s.calls >= FORECAST_GATE_MIN_CALLS && precision >= FORECAST_GATE_PRECISION,
  };
}

export function weeklyWindowStarts(endMs, weeks = BACKTEST_WEEKS) {
  const starts = [];
  for (let w = weeks; w >= 1; w -= 1) starts.push(endMs - w * 7 * DAY);
  return starts;
}

// --- build ----------------------------------------------------------------------

export function buildForecast({ times, ports }, crossings, { now = Date.now() } = {}) {
  const { portToSlug } = buildSlugMap(crossings);
  const byPort = new Map(crossings.map((c) => [canonicalPortNumber(c.port_number), c]));
  // Score complete UTC days only, so the window is the same all day.
  const backtestEnd = Math.floor(now / DAY) * DAY;
  const starts = weeklyWindowStarts(backtestEnd);
  const out = {};
  const report = [];
  for (const [port, values] of [...ports.entries()].sort(([a], [b]) => a.localeCompare(b))) {
    const crossing = byPort.get(port);
    const slug = portToSlug[port];
    if (!crossing || !slug) continue;
    const timezone = getPortTimezone(crossing);
    const cases = buildCases(times, values, timezone);
    const bt = backtest(cases, starts);
    const rising = gateDirection(bt.rising);
    const easing = gateDirection(bt.easing);
    const shown = new Set([rising.shown && 'rising', easing.shown && 'easing'].filter(Boolean));
    const row = {
      slug,
      port,
      name: crossingDisplayName(crossing, 'en'),
      timezone,
      backtest_cases: bt.cases,
      persistence_mae_minutes: bt.cases ? Math.round((bt.persistence_abs_error / bt.cases) * 10) / 10 : null,
      rising,
      easing,
    };
    report.push(row);
    if (!shown.size) continue;
    const cells = {};
    for (const [key, c] of buildCells(cases, Infinity)) {
      const call = callForCell(c);
      if (!call || !shown.has(call.direction)) continue;
      cells[key] = [call.direction === 'rising' ? 'r' : 'e', Math.round(call.agreement * 100) / 100, call.cases];
    }
    if (!Object.keys(cells).length) continue;
    out[slug] = { port, timezone, backtest: { rising, easing }, cells };
  }
  return {
    generated_at: new Date(now).toISOString(),
    source: 'data/archive (standard passenger lane, as stored by the BorderPulse collector)',
    history_first: times.length ? new Date(times[0]).toISOString() : null,
    history_last: times.length ? new Date(times.at(-1)).toISOString() : null,
    method: {
      horizon_minutes: FORECAST_HORIZON_MINUTES,
      move_minutes: FORECAST_MOVE_MINUTES,
      min_agreement: FORECAST_MIN_AGREEMENT,
      min_cell_cases: FORECAST_MIN_CELL_CASES,
      wait_bands: WAIT_BANDS,
      cell: 'port-local weekday or weekend, port-local hour, band of the current standard wait',
      gate: { precision: FORECAST_GATE_PRECISION, min_calls: FORECAST_GATE_MIN_CALLS },
      backtest_window: {
        from: new Date(starts[0]).toISOString(),
        to: new Date(backtestEnd).toISOString(),
        weeks: BACKTEST_WEEKS,
        note: 'Each week is scored with cells built only from data before that week.',
      },
    },
    crossings: out,
    report,
  };
}

function emptyForecast(reason) {
  return { generated_at: new Date().toISOString(), error: reason, crossings: {}, report: [] };
}

function write(doc) {
  const file = path.join(root, OUT_FILE);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, `${JSON.stringify(doc, null, 1)}\n`);
}

function main() {
  try {
    const current = JSON.parse(fs.readFileSync(path.join(root, 'public/data/crossings.json'), 'utf8'));
    const series = loadArchiveSeries();
    const doc = buildForecast(series, current.crossings || []);
    write(doc);
    const shown = Object.entries(doc.crossings).map(([slug, e]) =>
      `${slug} (${['rising', 'easing'].filter((d) => e.backtest[d].shown).join('+')})`);
    console.log(`[wait-forecast] ${series.times.length} fetches; forecast shown at ${shown.length} crossings: ${shown.join(', ') || 'none'}`);
  } catch (error) {
    console.warn(`[wait-forecast] skipped: ${error.message}`);
    write(emptyForecast('build failed; no forecast published'));
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url) && !process.argv.includes('--validate')) main();

/**
 * Does the gate itself hold up? Choose crossings on the four weeks before the
 * published backtest window, then score only those crossings on the window.
 * `node scripts/build-wait-forecast.mjs --validate` prints the result; it
 * writes nothing.
 */
export function validateGate({ times, ports }, crossings, { now = Date.now() } = {}) {
  const { portToSlug } = buildSlugMap(crossings);
  const byPort = new Map(crossings.map((c) => [canonicalPortNumber(c.port_number), c]));
  const end = Math.floor(now / DAY) * DAY;
  const recent = weeklyWindowStarts(end);
  const earlier = weeklyWindowStarts(end - BACKTEST_WEEKS * 7 * DAY);
  const totals = { rising: { crossings: [], calls: 0, right: 0 }, easing: { crossings: [], calls: 0, right: 0 } };
  for (const [port, values] of ports) {
    const crossing = byPort.get(port);
    if (!crossing || !portToSlug[port]) continue;
    const cases = buildCases(times, values, getPortTimezone(crossing));
    const before = backtest(cases, earlier);
    const after = backtest(cases, recent);
    for (const d of ['rising', 'easing']) {
      if (!gateDirection(before[d]).shown) continue;
      totals[d].crossings.push(portToSlug[port]);
      totals[d].calls += after[d].calls;
      totals[d].right += after[d].right;
    }
  }
  for (const d of ['rising', 'easing']) totals[d].precision = totals[d].calls ? Math.round((totals[d].right / totals[d].calls) * 1000) / 1000 : null;
  return {
    selected_on: { from: new Date(earlier[0]).toISOString(), to: new Date(recent[0]).toISOString() },
    scored_on: { from: new Date(recent[0]).toISOString(), to: new Date(end).toISOString() },
    ...totals,
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url) && process.argv.includes('--validate')) {
  const current = JSON.parse(fs.readFileSync(path.join(root, 'public/data/crossings.json'), 'utf8'));
  console.log(JSON.stringify(validateGate(loadArchiveSeries(), current.crossings || []), null, 1));
}
