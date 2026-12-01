// Short-range wait forecast: "leave now or in an hour".
//
// This is a gated DIRECTION call for the standard passenger lane, not a
// predicted number. See docs/WAIT-FORECAST.md and DECISIONS.md (2026-12-01).
//
// Why a direction and not minutes: backtested on the stored archive, no
// history-based estimate of the wait in 60 minutes beat simply assuming the
// current CBP report stays the same (mean absolute error ~9.1 min either way).
// What history does carry is the shape of the next hour in some situations:
// at some crossings, at a given port-local hour, with a similar line already
// at the booth, the wait has climbed within the hour far more often than not.
//
// The data job (scripts/build-wait-forecast.mjs) does all of the statistics
// once per build and writes public/data/wait-forecast.json. A visitor's
// browser only looks up one cell: (weekday/weekend, port-local hour, current
// wait band). Directions a crossing's own backtest did not earn are never
// written to the file, so the UI cannot show them.
import { nowInTz } from '../components/utils/crossingMeta.js';

export const FORECAST_HORIZON_MINUTES = 60;
// A "rise" or "easing" means at least this many minutes of change.
export const FORECAST_MOVE_MINUTES = 5;
// Share of past cases in the same cell that had to move the same way.
export const FORECAST_MIN_AGREEMENT = 0.65;
// Past cases a cell needs before it can make a call at all.
export const FORECAST_MIN_CELL_CASES = 8;
// A crossing shows a direction only when its last 4 weeks of out-of-sample
// calls in that direction were right at least this often, over enough calls.
export const FORECAST_GATE_PRECISION = 0.6;
export const FORECAST_GATE_MIN_CALLS = 20;

// Current standard wait, in bands. The same cell means "a similar line".
export const WAIT_BANDS = [10, 30, 60, 90];

export function waitBand(minutes) {
  if (typeof minutes !== 'number' || !Number.isFinite(minutes) || minutes < 0) return null;
  let band = 0;
  while (band < WAIT_BANDS.length && minutes >= WAIT_BANDS[band]) band += 1;
  return band;
}

// Port-local Saturday and Sunday. Day indices follow nowInTz (Sunday = 0).
export function isWeekendDay(day) {
  return day === 0 || day === 6;
}

export function forecastCellKey(weekend, hour, band) {
  return `${weekend ? 'we' : 'wd'}-${hour}-${band}`;
}

/** The cell a reading falls in, in the port's own clock. */
export function forecastCellFor(minutes, timezone, date = new Date()) {
  const band = waitBand(minutes);
  if (band == null || !timezone) return null;
  const { day, hour } = nowInTz(timezone, date);
  return { key: forecastCellKey(isWeekendDay(day), hour, band), weekend: isWeekendDay(day), hour, band };
}

/**
 * Look up the published call for a crossing's current reading.
 *
 * entry: one crossing from wait-forecast.json (`crossings[slug]`).
 * Returns null whenever there is nothing earned to say.
 */
export function forecastCall(entry, minutes, timezone, date = new Date()) {
  if (!entry || !entry.cells) return null;
  const cell = forecastCellFor(minutes, timezone, date);
  if (!cell) return null;
  const row = entry.cells[cell.key];
  if (!Array.isArray(row)) return null;
  const [code, agreement, cases] = row;
  const direction = code === 'r' ? 'rising' : code === 'e' ? 'easing' : null;
  if (!direction) return null;
  // Defense in depth: the builder already drops directions that failed the
  // gate, but a stale or hand-edited file must not resurrect one.
  const gate = entry.backtest?.[direction];
  if (!gate || !gate.shown) return null;
  return {
    direction,
    agreement,
    cases,
    weekend: cell.weekend,
    backtest: gate,
  };
}

let forecastPromise = null;

/** Fetch the published forecast file once per page load. */
export function loadWaitForecast(fetchImpl = typeof fetch === 'function' ? fetch : null) {
  if (!fetchImpl) return Promise.resolve(null);
  if (!forecastPromise) {
    forecastPromise = fetchImpl('/data/wait-forecast.json')
      .then((r) => (r && r.ok ? r.json() : null))
      .catch(() => null)
      .then((doc) => {
        if (!doc) forecastPromise = null; // allow a retry on the next mount
        return doc;
      });
  }
  return forecastPromise;
}
