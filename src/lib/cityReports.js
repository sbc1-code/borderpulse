import { fitDescription, fitTitle } from './searchSnippet.js';
import { CITIES } from './sponsors.js';
import { availableLaneWait } from './crossingAvailability.js';
import { buildSlugMap } from './slugs.js';
import { pickLightestHour } from './recommendations.js';
import { nowInTz } from '../components/utils/crossingMeta.js';

// One live wait report per border city: every crossing into the U.S. from that
// city, by lane, from the same CBP feed as the crossing pages. The five sponsor
// cities keep their business listings below the report. The rest are report
// only until a city has listings to sell. Single-crossing towns are left to
// their crossing page, which already answers the same question.
//
// `term` is what people in that city call the crossing: "garita" in Baja
// California and Sonora, "puente" along the Rio Grande.
const REPORT_SETTINGS = {
  juarez: { term: 'puentes', tz: 'America/Denver' },
  tijuana: { term: 'garitas', tz: 'America/Los_Angeles' },
  algodones: { term: 'garita', tz: 'America/Los_Angeles' },
  nogales: { term: 'garitas', tz: 'America/Phoenix' },
  progreso: { term: 'puentes', tz: 'America/Chicago' },
};

const REPORT_ONLY_CITIES = [
  {
    id: 'mexicali', name: 'Mexicali', from: { en: 'Calexico', es: 'Calexico' },
    term: 'garitas', tz: 'America/Los_Angeles',
    crossings: [['calexico-west', 'Calexico West'], ['calexico-east', 'Calexico East']],
  },
  {
    id: 'san-luis-rio-colorado', name: 'San Luis Río Colorado', from: { en: 'San Luis, Arizona', es: 'San Luis, Arizona' },
    term: 'garitas', tz: 'America/Phoenix',
    crossings: [['san-luis-san-luis-i', 'San Luis I'], ['san-luis-san-luis-ii', 'San Luis II']],
  },
  {
    id: 'piedras-negras', name: 'Piedras Negras', from: { en: 'Eagle Pass', es: 'Eagle Pass' },
    term: 'puentes', tz: 'America/Chicago',
    crossings: [['eagle-pass-bridge-i', 'Eagle Pass Bridge I'], ['eagle-pass-bridge-ii', 'Eagle Pass Bridge II']],
  },
  {
    id: 'nuevo-laredo', name: 'Nuevo Laredo', from: { en: 'Laredo', es: 'Laredo' },
    term: 'puentes', tz: 'America/Chicago',
    crossings: [
      ['laredo-bridge-i', 'Laredo Bridge I'], ['laredo-bridge-ii', 'Laredo Bridge II'],
      ['laredo-colombia-solidarity', 'Colombia Solidarity'],
    ],
  },
  {
    id: 'reynosa', name: 'Reynosa', from: { en: 'McAllen', es: 'McAllen' },
    term: 'puentes', tz: 'America/Chicago',
    crossings: [
      ['hidalgo-pharr-hidalgo', 'Hidalgo'], ['hidalgo-pharr-pharr', 'Pharr'],
      ['hidalgo-pharr-anzalduas-international-bridge', 'Anzalduas'],
    ],
  },
  {
    id: 'matamoros', name: 'Matamoros', from: { en: 'Brownsville', es: 'Brownsville' },
    term: 'puentes', tz: 'America/Chicago',
    crossings: [
      ['brownsville-gateway', 'Gateway'], ['brownsville-b-and-m', 'B&M'],
      ['brownsville-veterans-international', 'Veterans'], ['brownsville-los-indios', 'Los Indios'],
    ],
  },
];

export const REPORT_CITIES = [
  ...CITIES.map(city => ({ ...city, ...REPORT_SETTINGS[city.id], listings: true })),
  ...REPORT_ONLY_CITIES.map(city => ({ ...city, listings: false })),
];

export const reportCityById = id => REPORT_CITIES.find(c => c.id === id) || null;
export const reportCityForSlug = slug => REPORT_CITIES.find(c => c.crossings.some(([s]) => s === slug)) || null;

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
  // Name the crossings when the list is short enough to show whole.
  const named = joinLabels(labels, lang);
  const where = named.length <= 60 ? named : lang === 'es' ? `${labels.length} ${city.term}` : `${labels.length} crossings`;
  if (lang === 'es') {
    const term = capital(city.term);
    const waits = single(city) ? 'tiempo de espera' : 'tiempos de espera';
    return {
      h1: `${term} de ${city.name} hoy: ${waits}`,
      title: fitTitle([`${term} de ${city.name} hoy: ${waits} por carril`, `${term} de ${city.name} hoy: ${waits}`, `${term} de ${city.name} hoy`]),
      desc: fitDescription([
        `Espera reportada por CBP para entrar a EE. UU. desde ${city.name}: ${where}. Autos, Ready Lane, SENTRI y peatones, con la hora de cada reporte.`,
        `Espera reportada por CBP para entrar a EE. UU. desde ${city.name}: ${where}. Autos, Ready Lane, SENTRI y a pie, por carril.`,
        `Espera de CBP para entrar a EE. UU. desde ${city.name}, ${labels.length === 1 ? '1 cruce' : `${labels.length} ${city.term}`}: autos, Ready Lane, SENTRI y a pie, por carril.`,
      ]),
      intro: `Lo que CBP reporta para entrar a Estados Unidos desde ${city.name}, por carril. Revisa la hora de cada reporte antes de salir.`,
    };
  }
  return {
    h1: `${city.name} border wait times today`,
    title: fitTitle([`${city.name} border wait times today: ${labels.join(', ')}`, `${city.name} border wait times today, by lane`, `${city.name} border wait times today`]),
    desc: fitDescription([
      `CBP-reported waits to enter the U.S. from ${city.name}: ${where}. Cars, Ready Lane, SENTRI and pedestrians, each with its report time.`,
      `CBP-reported waits to enter the U.S. from ${city.name}: ${where}. Cars, Ready Lane, SENTRI and on foot, by lane.`,
      `CBP-reported waits to enter the U.S. from ${city.name}, ${labels.length === 1 ? '1 crossing' : `${labels.length} crossings`}: cars, Ready Lane, SENTRI and on foot, by lane.`,
    ]),
    intro: `What CBP reports for entering the U.S. from ${city.name}, by lane. Check each report time before you leave.`,
  };
}

// The city's crossings joined to the current feed. A lane appears only with a
// reported, open wait (same rule as comparisons); nothing is filled in.
export function cityReportRows(city, crossings = []) {
  const { portToSlug } = buildSlugMap(crossings);
  const bySlug = new Map(crossings.map(c => [portToSlug[c.port_number], c]));
  return city.crossings.map(([slug, label]) => {
    const crossing = bySlug.get(slug) || null;
    const closed = (crossing?.port_status || '').trim().toLowerCase() === 'closed';
    const lanes = !crossing || closed ? [] : REPORT_LANES.flatMap(lane => {
      const wait = availableLaneWait(crossing, lane.key);
      if (wait == null) return [];
      const raw = crossing.lanes[lane.key];
      return [{ key: lane.key, en: lane.en, es: lane.es, wait, lanesOpen: raw.lanes_open ?? null, updateTime: raw.update_time || null }];
    });
    return { slug, label, found: Boolean(crossing), closed, hours: crossing?.hours || null, lanes };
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
const WEEKDAYS = {
  en: ['Sundays', 'Mondays', 'Tuesdays', 'Wednesdays', 'Thursdays', 'Fridays', 'Saturdays'],
  es: ['domingos', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábados'],
};
export const weekdayPlural = (day, lang = 'en') => WEEKDAYS[lang === 'es' ? 'es' : 'en'][day] ?? '';

export function formatHourLabel(hour, lang = 'en') {
  if (!Number.isInteger(hour)) return '';
  const suffix = hour >= 12 ? (lang === 'es' ? 'p. m.' : 'PM') : (lang === 'es' ? 'a. m.' : 'AM');
  return `${hour % 12 || 12} ${suffix}`;
}

export function cityBestHours(city, crossings = [], aggregatesBySlug = {}, date = new Date()) {
  const { day } = nowInTz(city.tz, date);
  const { portToSlug } = buildSlugMap(crossings);
  const bySlug = new Map(crossings.map(c => [portToSlug[c.port_number], c]));
  const rows = city.crossings.map(([slug, label]) => {
    const crossing = bySlug.get(slug);
    const aggregate = aggregatesBySlug[slug];
    const best = crossing && Array.isArray(aggregate?.by_hour) ? pickLightestHour(crossing, aggregate.by_hour, day) : null;
    return { slug, label, hour: best?.hour ?? null, median: best?.median ?? null };
  });
  return { day, rows };
}
