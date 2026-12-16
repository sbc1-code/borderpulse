import { comparePairsFor } from './comparePairs.js';
import { hasPedestrianLane } from './crossingAvailability.js';
import { cityReportName, reportCityForSlug } from './reportCities.js';

// Use the same route inventory as the sitemap. Don't invent a comparison
// when a port is absent or infer pedestrian service from its name.
export function planningLinks(crossing, slug, bySlug, lang = 'en') {
  const es = lang === 'es';
  const links = [];
  const city = reportCityForSlug(slug);
  if (city) {
    links.push({
      path: `/${es ? 'ciudad' : 'city'}/${city.id}/`,
      label: cityReportName(city, lang),
    });
  }
  if (hasPedestrianLane(crossing)) {
    links.push({
      path: `/walk-or-drive/${slug}/`,
      label: es ? `¿A pie o en auto en ${crossing.name}?` : `Walk or drive at ${crossing.name}?`,
    });
  }
  for (const { path, otherSlug } of comparePairsFor(slug)) {
    const other = bySlug[otherSlug];
    if (!other) continue;
    links.push({
      path,
      label: es
        ? `Comparar esperas en ${crossing.name} y ${other.name}`
        : `Compare waits at ${crossing.name} and ${other.name}`,
    });
  }
  return links;
}
