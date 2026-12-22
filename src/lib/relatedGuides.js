import { cityReportName, reportCityById } from './reportCities.js';

// Dated road and travel notices go stale within weeks, so no guide sends
// readers to one. Same rule as scripts/lib/dated-notices.mjs.
const DATED = /^\d{4}-\d{2}-\d{2}-/;

// Guides that share the rarest tags come first: two guides about Nogales have
// more in common than two that both say "day-trips". Used by the guide page and
// by its prerendered HTML, so both show the same links.
// posts: [{ slug, lang, tags, pillar, date }]
export function relatedGuides(post, posts, limit = 5) {
  const pool = posts.filter(p => p.lang === post.lang && !p.draft && !DATED.test(p.slug));
  const seen = new Map();
  for (const p of pool) for (const tag of new Set(p.tags || [])) seen.set(tag, (seen.get(tag) || 0) + 1);
  const mine = new Set(post.tags || []);
  return pool
    .filter(p => p.slug !== post.slug)
    .map(p => ({
      p,
      score: (p.tags || []).reduce((sum, tag) => sum + (mine.has(tag) ? 1 / seen.get(tag) : 0), 0)
        + (p.pillar === post.pillar ? 0.01 : 0),
    }))
    .sort((a, b) => b.score - a.score || (b.p.date || '').localeCompare(a.p.date || '') || a.p.slug.localeCompare(b.p.slug))
    .slice(0, limit)
    .map(entry => entry.p);
}

const CITY_BY_TAG = {
  juarez: 'juarez', 'ciudad-juarez': 'juarez', 'el-paso': 'juarez',
  tijuana: 'tijuana', 'san-ysidro': 'tijuana', 'otay-mesa': 'tijuana', 'san-diego': 'tijuana',
  'los-algodones': 'algodones', andrade: 'algodones', yuma: 'algodones',
  mexicali: 'mexicali', calexico: 'mexicali',
  'san-luis': 'san-luis-rio-colorado', 'san-luis-rio-colorado': 'san-luis-rio-colorado',
  nogales: 'nogales', 'eagle-pass': 'piedras-negras', 'piedras-negras': 'piedras-negras',
  laredo: 'nuevo-laredo', 'nuevo-laredo': 'nuevo-laredo',
  reynosa: 'reynosa', mcallen: 'reynosa', hidalgo: 'reynosa', progreso: 'progreso', matamoros: 'matamoros',
};

// The live wait report for the city a guide is about. A guide that spans more
// than two cities links the full list instead, which the page already does.
export function guideCityLinks(post) {
  const ids = [...new Set((post.tags || []).map(tag => CITY_BY_TAG[tag]).filter(Boolean))];
  if (ids.length > 2) return [];
  const es = post.lang === 'es';
  return ids.map(id => ({ href: `/${es ? 'ciudad' : 'city'}/${id}/`, label: cityReportName(reportCityById(id), post.lang) }));
}
