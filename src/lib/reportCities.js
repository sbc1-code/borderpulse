// Report cities and the small helpers the home and crossing pages need, kept
// apart from cityReports.js so those pages don't load the city report's
// Spanish names, rows and titles. cityReports.js re-exports all of this.
import { CITIES } from './sponsors.js';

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

// The report's own name, as its h1 starts: "Nogales border wait times today",
// "Garitas de Nogales hoy". Links to the report use it as their words, so they
// carry what people search for the city ("nogales border wait times today").
export function cityReportName(city, lang = 'en') {
  if (lang === 'es') return `${city.term.charAt(0).toUpperCase()}${city.term.slice(1)} de ${city.name} hoy`;
  return `${city.name} border wait times today`;
}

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
