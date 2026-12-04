import { snapshotHtml } from './crossing-snapshot-html.mjs';
import { cityReportHtml } from './city-report-html.mjs';
import { buildSlugMap } from '../../src/lib/slugs.js';
import { REPORT_CITIES } from '../../src/lib/reportCities.js';
import { LIVE_PAGE_KINDS } from './live-page-paths.mjs';

// Swap the prerendered <main data-prerender> block of a crossing or city page
// for one built from a newer CBP payload, with the same generators the
// prerender uses. Only that block changes. The <head> (title, description,
// canonical, hreflang, JSON-LD) and every byte outside the block are copied
// from the prerendered page. The h1 must come out identical, or the
// prerendered page is returned unchanged: titles, descriptions and h1 of the
// crossing pages are frozen for a search measurement.

const CLOSE = '</main>';
const H1 = /<h1>[\s\S]*?<\/h1>/g;

export function findPrerenderBlock(html, marker) {
  if (typeof html !== 'string') return null;
  const open = `<main data-prerender="${marker}"`;
  const start = html.indexOf(open);
  if (start < 0 || html.indexOf(open, start + open.length) >= 0) return null;
  const headEnd = html.indexOf('</head>');
  const rootStart = html.lastIndexOf('<div id="root">', start);
  if (headEnd < 0 || rootStart < headEnd) return null;
  const close = html.indexOf(CLOSE, start);
  if (close < 0) return null;
  const end = close + CLOSE.length;
  const block = html.slice(start, end);
  if (block.indexOf('<main', 1) >= 0) return null;
  return { start, end, block };
}

function onlyH1(block) {
  const found = block.match(H1) || [];
  return found.length === 1 ? found[0] : null;
}

// The crossing slugs whose 30-day aggregates a city page reads.
export function cityAggregateSlugs(slug) {
  const city = REPORT_CITIES.find(c => c.id === slug);
  return city ? city.crossings.map(([crossingSlug]) => crossingSlug) : [];
}

export function liveBlock(target, payload, aggregatesBySlug = {}) {
  const crossings = Array.isArray(payload?.crossings) ? payload.crossings : null;
  if (!crossings || crossings.length === 0) throw new Error('payload has no crossings');
  const fetchedAt = payload.fetched_at;
  if (!Number.isFinite(Date.parse(fetchedAt))) throw new Error('payload has no valid fetched_at');
  if (target.type === 'crossing') {
    const { portToSlug } = buildSlugMap(crossings);
    const crossing = crossings.find(c => portToSlug[c.port_number] === target.slug);
    if (!crossing) throw new Error(`crossing ${target.slug} is not in the payload`);
    return snapshotHtml([crossing], portToSlug, fetchedAt, true, target.lang === 'es' ? { lang: 'es' } : {});
  }
  if (target.type === 'city') {
    const city = REPORT_CITIES.find(c => c.id === target.slug);
    if (!city) throw new Error(`city ${target.slug} is not a report city`);
    return cityReportHtml(city, crossings, fetchedAt, target.lang, aggregatesBySlug);
  }
  throw new Error(`unknown page type ${target.type}`);
}

// Returns { html, live: true } with the refreshed page, or the prerendered
// page unchanged as { html, live: false, reason }. Never throws.
export function liveHtml(staticHtml, target, payload, aggregatesBySlug = {}) {
  const unchanged = reason => ({ html: staticHtml, live: false, reason });
  try {
    const config = LIVE_PAGE_KINDS[target?.kind];
    if (!config || config.marker !== target.marker) return unchanged('unknown-kind');
    const found = findPrerenderBlock(staticHtml, target.marker);
    if (!found) return unchanged('no-block');
    const oldH1 = onlyH1(found.block);
    if (!oldH1) return unchanged('no-h1');
    const block = liveBlock(target, payload, aggregatesBySlug);
    if (!block.startsWith(`<main data-prerender="${target.marker}"`) || !block.endsWith(CLOSE)) return unchanged('bad-block');
    if (onlyH1(block) !== oldH1) return unchanged('h1-changed');
    return { html: staticHtml.slice(0, found.start) + block + staticHtml.slice(found.end), live: true };
  } catch (error) {
    return unchanged(`render-error: ${error?.message || error}`);
  }
}
