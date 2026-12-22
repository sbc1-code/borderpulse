// Builds /llms.txt and /llms-full.txt (llmstxt.org format) for AI answer
// engines. Everything listed comes from the repo's own data at build time:
// the CBP crossing snapshot, the report cities, the blog index (written by
// build-blog-index.mjs earlier in prebuild) and the tool pages the sitemap
// already lists. Run with: node scripts/build-llms.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildSlugMap } from '../src/lib/slugs.js';
import { groupCrossings, STATE_NAMES } from '../src/lib/crossingDirectory.js';
import { crossingSearchName } from '../src/lib/crossingSeo.js';
import { REPORT_CITIES } from '../src/lib/reportCities.js';
import { cityReportMeta } from '../src/lib/cityReports.js';
import { hasPedestrianLane } from '../src/lib/crossingAvailability.js';
import { COMPARE_PAIRS } from '../src/lib/comparePairs.js';
import { ABOUT_META, ATLAS_META, bestTimeIndexMeta } from '../src/lib/pageMeta.js';
import { CITIES_META } from '../src/lib/citiesIndex.js';
import { indexDescription as laneFlipIndexDescription, indexTitle as laneFlipIndexTitle } from '../src/lib/laneFlipCopy.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const BASE = 'https://borderpulse.com';

// Plain text for one markdown line: no line breaks, no em dashes, no
// brackets that would end a link title early.
export function clean(text) {
  return String(text ?? '')
    .replace(/\s+/g, ' ')
    .replace(/\s*\u2014\s*/g, ' - ')
    .trim();
}
const linkText = (text) => clean(text).replace(/\[/g, '(').replace(/\]/g, ')');
const capital = (text) => (text ? text[0].toUpperCase() + text.slice(1) : text);
const link = (title, url) => `[${linkText(title)}](${url})`;
const pageTitle = (title) => clean(title).replace(/\s*\|\s*BorderPulse$/, '');
const item = (title, url, note) => `- ${link(title, url)}${note ? `: ${clean(note)}` : ''}`;

const isDayTrip = (post) => (post.tags || []).includes('day-trips');
// Dated road notices drafted by the editorial pipeline. They stay in the full
// file; the short file keeps the evergreen guides.
const isNotice = (post) => post.source === 'ai-editorial';

// One entry per translation pair: the English post with its Spanish twin, or
// a post that has no twin on its own.
export function pairPosts(posts = []) {
  const live = posts.filter((p) => p && p.slug && !p.draft);
  const byKey = new Map();
  for (const p of live) {
    if (!p.translationKey) continue;
    if (!byKey.has(p.translationKey)) byKey.set(p.translationKey, {});
    byKey.get(p.translationKey)[p.lang] = p;
  }
  const seen = new Set();
  const pairs = [];
  for (const p of live) {
    if (seen.has(p.slug)) continue;
    const twins = p.translationKey ? byKey.get(p.translationKey) : null;
    const en = twins?.en || (p.lang === 'en' ? p : null);
    const es = twins?.es || (p.lang === 'es' ? p : null);
    const main = en || es;
    const other = main === en ? es : null;
    for (const x of [main, other]) if (x) seen.add(x.slug);
    pairs.push({ main, other });
  }
  return pairs;
}

function postLine(pair, { withDescription = true } = {}) {
  const { main, other } = pair;
  const parts = [];
  if (withDescription && main.description) parts.push(clean(main.description).replace(/([^.?!])$/, '$1.'));
  if (other) parts.push(`Spanish: ${link(other.title, `${BASE}/blog/${other.slug}/`)}`);
  return `- ${link(main.title, `${BASE}/blog/${main.slug}/`)}${parts.length ? `: ${parts.join(' ')}` : ''}`;
}

function crossingRows(crossings = []) {
  const { portToSlug } = buildSlugMap(crossings);
  return { portToSlug, groups: groupCrossings(crossings, portToSlug) };
}

function header({ crossingCount, cityCount, generatedAt, fetchedAt }) {
  return [
    '# BorderPulse',
    '',
    '> Wait times at US-Mexico land border crossings into the United States, in English and Spanish, from U.S. Customs and Border Protection (CBP) data.',
    '',
    `BorderPulse (borderpulse.com) has a page for each of ${crossingCount} US-Mexico crossings in the CBP feed, in English under /crossing/ and in Spanish under /cruce/, and a report for ${cityCount} border cities that lists every crossing from that city into the U.S.`,
    '',
    'Where the times come from: CBP\'s public Border Wait Times feed (bwt.cbp.gov). BorderPulse does not change the reported lane waits. CBP does not publish southbound wait times into Mexico, so the site does not show a southbound wait.',
    '',
    'What the times mean: the headline wait on crossing and city pages is CBP\'s reported delay for the standard passenger vehicle lane, northbound into the U.S. It is an estimate that CBP reports per port, with its own report time, not a measured trip. SENTRI, Ready Lane, pedestrian and commercial lanes are shown separately when CBP reports them.',
    '',
    'How fresh they are: when a page is open in a browser it asks the site\'s live endpoint, which reads the CBP feed and is cached for about 5 minutes, and it asks again every 5 minutes. A scheduled job also saves a snapshot every 15 minutes, which serves as a backup and builds the history. The text built into each page\'s HTML comes from the snapshot at the last site build. Crossing and city pages show the time of each CBP report.',
    '',
    'History: typical waits and best times are medians of stored snapshots from the last 30 days. They describe past reports and do not predict a future wait.',
    '',
    'How to cite: link the crossing or city page URL and give the CBP report time shown on it, since waits change through the day. For how the numbers are made, link the methodology page.',
    '',
    `Generated at build: ${generatedAt}, from the site's own crossing list${fetchedAt ? ` (CBP snapshot fetched ${fetchedAt})` : ''}, city reports and guide index.`,
  ];
}

function startHere() {
  return [
    '## Start here',
    '',
    item('All US-Mexico border wait times', `${BASE}/`, 'Every crossing, grouped by state and city, west to east.'),
    item('Tiempos de espera en la frontera', `${BASE}/es/`, 'The same list in Spanish.'),
    item('Methodology', `${BASE}/methodology/`, 'Sources, refresh schedule, median over mean, and the 30-day window.'),
    item('Metodología', `${BASE}/metodologia/`, 'Methodology in Spanish.'),
    item('About BorderPulse', `${BASE}/about/`, ABOUT_META.en.description),
  ];
}

function cityLines() {
  return REPORT_CITIES.map((city) => {
    const en = cityReportMeta(city, 'en');
    const es = cityReportMeta(city, 'es');
    const names = city.crossings.map(([, label]) => label).join(', ');
    return `- ${link(en.h1, `${BASE}/city/${city.id}/`)}: CBP-reported waits by lane for every crossing from ${clean(city.name)} into ${clean(city.from.en)}: ${clean(names)}. Spanish: ${link(es.h1, `${BASE}/ciudad/${city.id}/`)}`;
  });
}

function crossingSections(groups, { full = false } = {}) {
  const out = [];
  for (const { state, groups: stateGroups } of groups) {
    out.push('', `## Crossings in ${STATE_NAMES[state]?.en || state}`, '');
    for (const { city, rows } of stateGroups) {
      for (const { crossing, slug } of rows) {
        const en = crossingSearchName(crossing, 'en');
        const es = capital(crossingSearchName(crossing, 'es'));
        const where = city ? `, from ${clean(city.name)} to ${clean(city.from.en)}` : '';
        const notes = [`CBP port ${crossing.port_number}${where}.`];
        if (full) {
          if (crossing.hours) notes.push(`CBP posted hours at build: ${clean(crossing.hours)}.`);
          notes.push(`Best time: ${link(`Best time to cross ${en}`, `${BASE}/best-time/${slug}/`)}.`);
          if (hasPedestrianLane(crossing)) notes.push(`Walk or drive: ${link(`Walk or drive at ${en}`, `${BASE}/walk-or-drive/${slug}/`)}.`);
        }
        notes.push(`Spanish: ${link(es, `${BASE}/cruce/${slug}/`)}`);
        out.push(`- ${link(en, `${BASE}/crossing/${slug}/`)}: ${notes.join(' ')}`);
      }
    }
  }
  return out;
}

function toolLines(crossingCount) {
  return [
    '## Tools',
    '',
    item(pageTitle(bestTimeIndexMeta('en', crossingCount).title), `${BASE}/best-time/`, bestTimeIndexMeta('en', crossingCount).description),
    item(pageTitle(laneFlipIndexTitle('en')), `${BASE}/lane-flip/`, laneFlipIndexDescription('en')),
    item(pageTitle(ATLAS_META.en.title), `${BASE}/atlas/`, ATLAS_META.en.description),
    item('Border wait times by city', `${BASE}/cities/`, CITIES_META.en.desc),
    item('Garitas y puentes por ciudad', `${BASE}/ciudades/`, 'The list of cities in Spanish.'),
    item('Atlas en español', `${BASE}/es/atlas/`, 'The Crossing Atlas in Spanish.'),
    item('Wait-time widget', `${BASE}/widget/`, 'Show official CBP wait times for a crossing or a border city on another site. Free, no sign-up and no API key.'),
    item('Widget en español', `${BASE}/es/widget/`, 'The widget guide in Spanish.'),
  ];
}

function compareLines(crossings, portToSlug) {
  const bySlug = new Map();
  for (const c of crossings) if (portToSlug[c.port_number] && !bySlug.has(portToSlug[c.port_number])) bySlug.set(portToSlug[c.port_number], c);
  return COMPARE_PAIRS.filter(([a, b]) => bySlug.has(a) && bySlug.has(b))
    .map(([a, b]) => item(`${crossingSearchName(bySlug.get(a), 'en')} vs ${crossingSearchName(bySlug.get(b), 'en')}`, `${BASE}/compare/${a}-vs-${b}/`,
      'CBP-reported standard lane waits, lightest hour and 30-day patterns side by side.'));
}

export function buildLlms({ crossings = [], posts = [], generatedAt, fetchedAt = null } = {}) {
  const { portToSlug, groups } = crossingRows(crossings);
  const crossingCount = new Set(Object.values(portToSlug)).size;
  const pairs = pairPosts(posts);
  const guides = pairs.filter(({ main }) => !isDayTrip(main) && !isNotice(main));
  const dayTrips = pairs.filter(({ main }) => isDayTrip(main));
  const notices = pairs.filter(({ main }) => isNotice(main) && !isDayTrip(main));
  const head = header({ crossingCount, cityCount: REPORT_CITIES.length, generatedAt, fetchedAt });

  const short = [
    ...head,
    '',
    ...startHere(),
    '',
    '## City reports',
    '',
    ...cityLines(),
    ...crossingSections(groups),
    '',
    ...toolLines(crossingCount),
  ];
  if (guides.length) short.push('', '## Guides', '', ...guides.map((p) => postLine(p)));
  short.push(
    '',
    '## Optional',
    '',
    item('Full list', `${BASE}/llms-full.txt`, 'Every crossing with its CBP port, posted hours and best-time page, the comparison pages, the day-trip guides from border towns and the dated road notices.'),
    ...(posts.length ? [item('Blog', `${BASE}/blog/`, 'All guides and notices.')] : []),
    item('Sitemap', `${BASE}/sitemap.xml`, 'Every listed page, with its Spanish alternate where one exists.'),
    item('RSS', `${BASE}/rss.xml`, 'Guides and notices as a feed.'),
  );

  const fullLines = [
    ...head,
    '',
    ...startHere(),
    '',
    '## City reports',
    '',
    ...cityLines(),
    ...crossingSections(groups, { full: true }),
    '',
    ...toolLines(crossingCount),
  ];
  const compares = compareLines(crossings, portToSlug);
  if (compares.length) fullLines.push('', '## Crossing comparisons', '', ...compares);
  if (guides.length) fullLines.push('', '## Guides', '', ...guides.map((p) => postLine(p)));
  if (dayTrips.length) fullLines.push('', '## Day trips from border towns', '', ...dayTrips.map((p) => postLine(p)));
  if (notices.length) fullLines.push('', '## Dated road and travel notices', '', ...notices.map((p) => postLine(p, { withDescription: false })));

  return { llms: `${short.join('\n')}\n`, full: `${fullLines.join('\n')}\n` };
}

function readJson(file, fallback) {
  try {
    return JSON.parse(fs.readFileSync(path.resolve(root, file), 'utf8'));
  } catch {
    return fallback;
  }
}

function main() {
  const doc = readJson('public/data/crossings.json', null);
  if (!doc?.crossings?.length) throw new Error('public/data/crossings.json has no crossings');
  const blog = readJson('public/data/blog/index.json', { posts: [] });
  const generatedAt = new Date().toISOString().slice(0, 16).replace('T', ' ') + ' UTC';
  const fetchedAt = Number.isFinite(Date.parse(doc.fetched_at))
    ? new Date(doc.fetched_at).toISOString().slice(0, 16).replace('T', ' ') + ' UTC'
    : null;
  const { llms, full } = buildLlms({ crossings: doc.crossings, posts: blog.posts || [], generatedAt, fetchedAt });
  for (const [name, body] of [['llms.txt', llms], ['llms-full.txt', full]]) {
    fs.writeFileSync(path.resolve(root, 'public', name), body);
    const distDir = path.resolve(root, 'dist');
    if (fs.existsSync(distDir)) fs.writeFileSync(path.resolve(distDir, name), body);
  }
  console.log(`[llms] wrote llms.txt (${Buffer.byteLength(llms)} bytes) and llms-full.txt (${Buffer.byteLength(full)} bytes)`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  // Like the wait archive, a failure here is logged and never blocks the data
  // build. The release check (scripts/test-llms-txt.mjs) fails if a file is missing.
  try {
    main();
  } catch (error) {
    console.error(`[llms] not written: ${error.message}`);
  }
}
