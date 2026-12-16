import { fitDescription, fitTitle } from './searchSnippet.js';
import { availableLaneWait } from './crossingAvailability.js';
import { isSparseCell } from './aggregates.js';
import { buildSlugMap } from './slugs.js';
import { pickLightestHour } from './recommendations.js';
import { nowInTz } from '../components/utils/crossingMeta.js';
import { hasCameras } from './cameraPorts.js';
import { crossingName } from './crossingEsNames.js';
import { cityReportName } from './reportCities.js';

export { REPORT_CITIES, reportCityById, reportCityForSlug, cityReportName, formatHourLabel, weekdayPlural } from './reportCities.js';
export { crossingName } from './crossingEsNames.js';

// How people search for the city on each side when it differs from its name.
const SEARCH_NAMES = { juarez: 'Juárez' };

// Lanes a traveler chooses between. Commercial lanes stay on the crossing page.
export const REPORT_LANES = [
  { key: 'passenger_standard', en: 'Cars, standard', es: 'Autos, fila normal' },
  { key: 'passenger_ready', en: 'Cars, Ready Lane', es: 'Autos, Ready Lane' },
  { key: 'passenger_sentri', en: 'Cars, SENTRI', es: 'Autos, SENTRI' },
  { key: 'pedestrian_standard', en: 'On foot, standard', es: 'A pie, fila normal' },
  { key: 'pedestrian_ready', en: 'On foot, Ready Lane', es: 'A pie, Ready Lane' },
];

const capital = word => word.charAt(0).toUpperCase() + word.slice(1);
const single = city => city.crossings.length === 1;

function joinLabels(labels, lang) {
  if (labels.length < 2) return labels.join('');
  const and = lang === 'es' ? ' y ' : ' and ';
  return `${labels.slice(0, -1).join(', ')}${and}${labels[labels.length - 1]}`;
}

// Titles and descriptions are fitted to what a search result shows whole
// (src/lib/searchSnippet.js): the brand suffix goes first, the meaning last.

// Titles follow how people ask: "garitas tijuana hoy", "puentes juárez hoy",
// "tijuana border wait times today". No date in the title: the dated line on
// the page comes from the data's own fetch time, so it cannot go stale apart
// from the numbers it describes.
export function cityReportMeta(city, lang = 'en') {
  const labels = city.crossings.map(([, label]) => label);
  const compare = city.id === 'tijuana' || city.id === 'nogales';
  // Name the crossings when the list is short enough to show whole.
  const named = joinLabels(labels, lang);
  const where = named.length <= 60 ? named : lang === 'es' ? `${labels.length} ${city.term}` : `${labels.length} crossings`;
  if (lang === 'es') {
    const term = capital(city.term);
    const waits = single(city) ? 'tiempo de espera' : 'tiempos de espera';
    // Local short names ("Santa Fe, Libre y Zaragoza"), as many as fit.
    const shorts = city.crossings.map(([slug, label]) => crossingName(slug, label, 'es', 'short'));
    const lists = single(city) ? [] : shorts.map((_, i) => joinLabels(shorts.slice(0, shorts.length - i), 'es')).slice(0, -1);
    const search = SEARCH_NAMES[city.id] || city.name;
    const shortWhere = joinLabels(shorts, 'es');
    return {
      h1: `${cityReportName(city, 'es')}: ${waits}`,
      title: fitTitle([
        ...lists.map(list => `Reporte de ${city.term} ${search} hoy: ${list}`),
        ...lists.map(list => `${term} de ${city.name} hoy: ${list}`),
        `${term} de ${city.name} hoy: ${waits} por carril`, `${term} de ${city.name} hoy: ${waits}`, `${term} de ${city.name} hoy`,
      ]),
      desc: fitDescription([
        ...(single(city) || shortWhere.length > 60 ? [] : [
          `Espera reportada por CBP para entrar a EE. UU. desde ${city.name}: ${shortWhere}. Autos, Ready Lane, SENTRI y peatones, con la hora de cada reporte.`,
          `Espera reportada por CBP desde ${city.name}: ${shortWhere}. Autos, Ready Lane, SENTRI y a pie, con la hora de cada reporte.`,
        ]),
        `Espera reportada por CBP para entrar a EE. UU. desde ${city.name}: ${where}. Autos, Ready Lane, SENTRI y peatones, con la hora de cada reporte.`,
        `Espera reportada por CBP para entrar a EE. UU. desde ${city.name}: ${where}. Autos, Ready Lane, SENTRI y a pie, por carril.`,
        `Espera de CBP para entrar a EE. UU. desde ${city.name}, ${labels.length === 1 ? '1 cruce' : `${labels.length} ${city.term}`}: autos, Ready Lane, SENTRI y a pie, por carril.`,
      ]),
      intro: compare ? `Compara las filas de ${shortWhere} por tipo de carril. Revisa la hora de cada reporte de CBP.`
        : `Lo que CBP reporta para entrar a Estados Unidos desde ${city.name}, por carril. Revisa la hora de cada reporte antes de salir.`,
    };
  }
  return {
    h1: cityReportName(city, 'en'),
    title: fitTitle([`${city.name} border wait times today: ${labels.join(', ')}`, `${city.name} border wait times today, by lane`, `${city.name} border wait times today`]),
    desc: fitDescription([
      `CBP-reported waits to enter the U.S. from ${city.name}: ${where}. Cars, Ready Lane, SENTRI and pedestrians, each with its report time.`,
      `CBP-reported waits to enter the U.S. from ${city.name}: ${where}. Cars, Ready Lane, SENTRI and on foot, by lane.`,
      `CBP-reported waits to enter the U.S. from ${city.name}, ${labels.length === 1 ? '1 crossing' : `${labels.length} crossings`}: cars, Ready Lane, SENTRI and on foot, by lane.`,
    ]),
    intro: compare ? `Compare border wait times at ${where} by lane. Check the time of each CBP report.`
      : `What CBP reports for entering the U.S. from ${city.name}, by lane. Check each report time before you leave.`,
  };
}

// The city's crossings joined to the current feed. A lane appears only with a
// reported, open wait (same rule as comparisons); nothing is filled in.
export function cityReportRows(city, crossings = [], lang = 'en') {
  const { portToSlug } = buildSlugMap(crossings);
  const bySlug = new Map(crossings.map(c => [portToSlug[c.port_number], c]));
  return city.crossings.map(([slug, english]) => {
    const label = crossingName(slug, english, lang);
    const crossing = bySlug.get(slug) || null;
    const closed = (crossing?.port_status || '').trim().toLowerCase() === 'closed';
    const lanes = !crossing || closed ? [] : REPORT_LANES.flatMap(lane => {
      const wait = availableLaneWait(crossing, lane.key);
      if (wait == null) return [];
      const raw = crossing.lanes[lane.key];
      return [{ key: lane.key, en: lane.en, es: lane.es, wait, lanesOpen: raw.lanes_open ?? null, updateTime: raw.update_time || null }];
    });
    const cameras = Boolean(crossing && hasCameras(crossing.port_number));
    return { slug, label, found: Boolean(crossing), closed, hours: crossing?.hours || null, cameras, lanes };
  });
}

// The crossing with the shortest reported standard car wait. Null unless at
// least two crossings report one and a single crossing is lowest, so a tie or
// a lone report is never presented as a pick. Callers show it only while the
// snapshot is fresh, and it compares reported waits, not total trip time.
export function shortestStandard(rows) {
  const reported = rows
    .map(row => ({ slug: row.slug, wait: row.lanes.find(l => l.key === 'passenger_standard')?.wait }))
    .filter(row => typeof row.wait === 'number');
  if (reported.length < 2) return null;
  const min = Math.min(...reported.map(r => r.wait));
  const lowest = reported.filter(r => r.wait === min);
  return lowest.length === 1 ? lowest[0].slug : null;
}

// One sentence naming the shortest standard car wait, for the top of the
// report. `past` is for a fixed snapshot (the prerendered page), which says
// "in this snapshot" instead of "now". Null without a single shortest.
export function shortestSummary(rows, slug, lang = 'en', { past = false } = {}) {
  const row = rows.find(r => r.slug === slug);
  const wait = row?.lanes.find(l => l.key === 'passenger_standard')?.wait;
  if (typeof wait !== 'number') return null;
  if (lang === 'es') {
    return past
      ? `En esta instantánea, la menor espera reportada en autos, fila normal, fue ${row.label}: ${wait} min.`
      : `Menor espera reportada ahora en autos, fila normal: ${row.label}, ${wait} min.`;
  }
  return past
    ? `In this snapshot, the shortest reported standard car wait was ${row.label}: ${wait} min.`
    : `Shortest reported standard car wait now: ${row.label}, ${wait} min.`;
}

// "lunes, 30 de noviembre de 2026, 11:38 a.m. (hora de Tijuana)" in the city's own clock, from
// the snapshot's fetch time. Null when the timestamp is missing or invalid.
export function reportDateLabel(fetchedAt, city, lang = 'en') {
  const time = Date.parse(fetchedAt);
  if (!Number.isFinite(time)) return null;
  const stamp = new Intl.DateTimeFormat(lang === 'es' ? 'es-MX' : 'en-US', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
    hour: 'numeric', minute: '2-digit', timeZone: city.tz,
  }).format(new Date(time));
  return lang === 'es' ? `${stamp} (hora de ${city.name})` : `${stamp} (${city.name} time)`;
}

// Historical lightest standard-car hour per crossing for the city's current
// weekday, from the 30-day aggregates. The same statistic and filters as the
// crossing cards (sample floor, posted hours): it covers the whole local day,
// may already have passed and is not a forecast. Callers must say so.

export function cityBestHours(city, crossings = [], aggregatesBySlug = {}, date = new Date(), lang = 'en') {
  const { day } = nowInTz(city.tz, date);
  const { portToSlug } = buildSlugMap(crossings);
  const bySlug = new Map(crossings.map(c => [portToSlug[c.port_number], c]));
  const rows = city.crossings.map(([slug, english]) => {
    const label = crossingName(slug, english, lang);
    const crossing = bySlug.get(slug);
    const aggregate = aggregatesBySlug[slug];
    const best = crossing && Array.isArray(aggregate?.by_hour) ? pickLightestHour(crossing, aggregate.by_hour, day) : null;
    return { slug, label, hour: best?.hour ?? null, median: best?.median ?? null };
  });
  return { day, rows };
}

// 30-day median standard-car wait for the city's current local weekday and
// hour. Shown only as clearly labeled historical context when CBP omits a
// current wait for a crossing in this snapshot.
export function cityTypicalNow(city, aggregatesBySlug = {}, date = new Date()) {
  const { day, hour } = nowInTz(city.tz, date);
  const bySlug = {};
  for (const [slug] of city.crossings) {
    const byHour = aggregatesBySlug[slug]?.by_hour;
    const slot = Array.isArray(byHour) ? byHour.find(row => row.day === day && row.hour === hour) : null;
    if (slot && !isSparseCell(slot)) bySlug[slug] = { hour, median: slot.median };
  }
  return bySlug;
}
