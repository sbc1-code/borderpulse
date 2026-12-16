// The home list: every crossing, west to east, grouped the way people think
// about them: by state, then by the city they cross from. A crossing that
// belongs to no city report is listed under its state.
import { REPORT_CITIES } from './reportCities.js';

// Only the homepage needs these short labels for its city report links.
export function waitComparison(id, lang) {
  const es = lang === 'es';
  if (id === 'tijuana') return es ? 'Otay y San Ysidro' : 'Otay Mesa and San Ysidro';
  if (id === 'nogales') return es ? 'DeConcini, Mariposa y Morley' : 'DeConcini, Mariposa and Morley';
  return null;
}

export const STATE_ORDER = ['CA', 'AZ', 'NM', 'TX'];
export const STATE_NAMES = {
  CA: { en: 'California', es: 'California' },
  AZ: { en: 'Arizona', es: 'Arizona' },
  NM: { en: 'New Mexico', es: 'Nuevo México' },
  TX: { en: 'Texas', es: 'Texas' },
};

// West to east along the border.
const CITY_ORDER = [
  'tijuana', 'mexicali', 'algodones', 'san-luis-rio-colorado', 'nogales', 'juarez',
  'piedras-negras', 'nuevo-laredo', 'reynosa', 'progreso', 'matamoros',
];

/**
 * @returns {{ state: string, groups: { city: object|null, rows: { crossing: object, slug: string, label: string }[] }[] }[]}
 * Only states and groups that have at least one of the given crossings.
 */
export function groupCrossings(crossings = [], portToSlug = {}) {
  const bySlug = new Map();
  for (const crossing of crossings) {
    const slug = portToSlug[crossing.port_number];
    if (slug) bySlug.set(slug, crossing);
  }
  const placed = new Set();
  const byState = new Map(STATE_ORDER.map((state) => [state, []]));
  const cities = [...REPORT_CITIES].sort((a, b) => CITY_ORDER.indexOf(a.id) - CITY_ORDER.indexOf(b.id));
  for (const city of cities) {
    const rows = city.crossings
      .filter(([slug]) => bySlug.has(slug))
      .map(([slug, label]) => ({ crossing: bySlug.get(slug), slug, label }));
    if (!rows.length) continue;
    rows.forEach((row) => placed.add(row.slug));
    const state = rows[0].crossing.state;
    if (!byState.has(state)) byState.set(state, []);
    byState.get(state).push({ city, rows });
  }
  for (const [slug, crossing] of bySlug) {
    if (placed.has(slug)) continue;
    if (!byState.has(crossing.state)) byState.set(crossing.state, []);
    const groups = byState.get(crossing.state);
    let rest = groups.find((group) => group.city === null);
    if (!rest) {
      rest = { city: null, rows: [] };
      groups.push(rest);
    }
    rest.rows.push({ crossing, slug, label: crossing.name });
  }
  return [...byState.entries()]
    .filter(([, groups]) => groups.length)
    .map(([state, groups]) => ({ state, groups }));
}
