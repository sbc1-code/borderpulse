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

const COPY = {
  en: {
    days: DAYS,
    none: (days) => `Not enough CBP reports in the last ${days} days to name a lightest hour by weekday. Hours with fewer than ${MIN_CELL_SAMPLES} reports are left out.`,
    heading: 'Lightest and heaviest hour by day',
    day: 'Day', light: 'Lightest hour', heavy: 'Heaviest hour',
    cell: (hour, median) => `${hourLabel(hour)} (median ${median} min)`,
    overall: (count, days, name, median) => `Across all ${count} standard-passenger reports in the last ${days} days, the median wait at ${name} was ${median} min.`,
    note: (days) => `Medians of CBP standard-passenger reports from the last ${days} days, in local time at the crossing. Hours with fewer than ${MIN_CELL_SAMPLES} reports, or outside CBP's posted hours, are left out. These are past patterns, not a forecast; check the current wait before you leave.`,
    locale: 'en-US',
  },
  es: {
    days: ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'],
    none: (days) => `No hay suficientes reportes de CBP en los últimos ${days} días para señalar la hora más ligera por día. Se omiten las horas con menos de ${MIN_CELL_SAMPLES} reportes.`,
    heading: 'Hora más ligera y más pesada por día',
    day: 'Día', light: 'Hora más ligera', heavy: 'Hora más pesada',
    cell: (hour, median) => `${hourLabel(hour)} (mediana ${median} min)`,
    overall: (count, days, name, median) => `En los ${count} reportes de autos en carril general de los últimos ${days} días, la espera mediana en ${name} fue de ${median} min.`,
    note: (days) => `Medianas de los reportes de CBP para autos en carril general de los últimos ${days} días, en hora local del cruce. Se omiten las horas con menos de ${MIN_CELL_SAMPLES} reportes o fuera del horario publicado por CBP. Son patrones pasados, no un pronóstico; revisa la espera actual antes de salir.`,
    locale: 'es-MX',
  },
};

// lang: 'en' (default) or 'es'. name: how the crossing is named in the summary.
export function bestTimeTableHtml(crossing, aggregate, { lang = 'en', name = crossing?.name } = {}) {
  const t = COPY[lang === 'es' ? 'es' : 'en'];
  const days = aggregate?.lookback_days || 30;
  const rows = weekdayRows(crossing, aggregate);
  if (!rows.length) return `<p>${esc(t.none(days))}</p>`;
  const body = rows.map((r) => `<tr><th scope="row">${esc(t.days[r.day])}</th><td>${esc(t.cell(r.lightest.hour, r.lightest.median))}</td><td>${esc(t.cell(r.heaviest.hour, r.heaviest.median))}</td></tr>`).join('');
  const overall = aggregate?.overall_median != null && aggregate?.sample_count
    ? `<p>${esc(t.overall(Number(aggregate.sample_count).toLocaleString(t.locale), days, name, aggregate.overall_median))}</p>`
    : '';
  return `<h2>${esc(t.heading)}</h2>
    <table><thead><tr><th scope="col">${esc(t.day)}</th><th scope="col">${esc(t.light)}</th><th scope="col">${esc(t.heavy)}</th></tr></thead><tbody>${body}</tbody></table>
    ${overall}
    <p>${esc(t.note(days))}</p>`;
}
