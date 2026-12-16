// Prerendered weekday table for /best-time/<slug>/: the lightest and heaviest
// eligible hour per day, so the HTML a crawler reads first carries the page's
// actual answer, not one sentence. Uses the same eligibility as the React page
// (src/lib/recommendations.js): at least MIN_CELL_SAMPLES reports in the cell
// and inside CBP's posted hours. Historical medians, never a forecast.
import { eligibleHourEntries } from '../../src/lib/recommendations.js';
import { MIN_CELL_SAMPLES } from '../../src/lib/aggregates.js';

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const esc = (s) => String(s).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

export function hourLabel(hour) {
  const h = Number(hour);
  return `${h % 12 || 12} ${h >= 12 ? 'PM' : 'AM'}`;
}

// One row per weekday that has at least one eligible hour.
export function weekdayRows(crossing, aggregate) {
  const byHour = aggregate?.by_hour;
  if (!Array.isArray(byHour)) return [];
  const rows = [];
  for (let day = 0; day < 7; day += 1) {
    const entries = eligibleHourEntries(crossing, byHour, day);
    if (!entries.length) continue;
    const lightest = entries[0];
    const heaviest = entries[entries.length - 1];
    rows.push({ day, dayName: DAYS[day], lightest, heaviest, hours: entries.length });
  }
  return rows;
}

export function bestTimeTableHtml(crossing, aggregate) {
  const rows = weekdayRows(crossing, aggregate);
  if (!rows.length) {
    return `<p>Not enough CBP reports in the last ${esc(aggregate?.lookback_days || 30)} days to name a lightest hour by weekday. Hours with fewer than ${MIN_CELL_SAMPLES} reports are left out.</p>`;
  }
  const body = rows.map((r) => `<tr><th scope="row">${esc(r.dayName)}</th><td>${esc(hourLabel(r.lightest.hour))} (median ${esc(r.lightest.median)} min)</td><td>${esc(hourLabel(r.heaviest.hour))} (median ${esc(r.heaviest.median)} min)</td></tr>`).join('');
  const overall = aggregate?.overall_median != null && aggregate?.sample_count
    ? `<p>Across all ${esc(Number(aggregate.sample_count).toLocaleString('en-US'))} standard-passenger reports in the last ${esc(aggregate.lookback_days || 30)} days, the median wait at ${esc(crossing.name)} was ${esc(aggregate.overall_median)} min.</p>`
    : '';
  return `<h2>Lightest and heaviest hour by day</h2>
    <table><thead><tr><th scope="col">Day</th><th scope="col">Lightest hour</th><th scope="col">Heaviest hour</th></tr></thead><tbody>${body}</tbody></table>
    ${overall}
    <p>Medians of CBP standard-passenger reports from the last ${esc(aggregate?.lookback_days || 30)} days, in local time at the crossing. Hours with fewer than ${MIN_CELL_SAMPLES} reports, or outside CBP's posted hours, are left out. These are past patterns, not a forecast; check the current wait before you leave.</p>`;
}
