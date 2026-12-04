import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { isConsentRegionTimeZone, networkAdsAllowed } from '../src/lib/adRegion.js';
import { crossingShareText } from '../src/lib/shareText.js';
import { groupCrossings, STATE_ORDER } from '../src/lib/crossingDirectory.js';
import { parseMyCrossing } from '../src/lib/myCrossing.js';
import { WAIT_STATUS, waitStatusKey } from '../src/lib/waitStatus.js';
import { missingWaitReason } from '../src/lib/laneState.js';
import { buildSlugMap } from '../src/lib/slugs.js';
import { REPORT_CITIES } from '../src/lib/cityReports.js';
import { routeModulesFor } from './lib/route-preload-tags.mjs';

const feed = JSON.parse(fs.readFileSync(new URL('../public/data/crossings.json', import.meta.url), 'utf8'));
const lane = (delay_minutes, update_time, extra = {}) => ({ status: delay_minutes === 0 ? 'no delay' : 'delay', delay_minutes, lanes_open: 2, update_time, ...extra });

test('the ad script is held back in EU, EEA, UK and Swiss time zones only', () => {
  for (const tz of ['Europe/Madrid', 'Europe/London', 'Europe/Zurich', 'Europe/Dublin', 'Europe/Oslo', 'Atlantic/Canary', 'Atlantic/Reykjavik', 'Asia/Nicosia', 'America/Martinique']) {
    assert.equal(isConsentRegionTimeZone(tz), true, tz);
    assert.equal(networkAdsAllowed(tz), false, tz);
  }
  for (const tz of ['America/Tijuana', 'America/Los_Angeles', 'America/Ciudad_Juarez', 'America/Chicago', 'America/Mexico_City', 'America/Phoenix', 'UTC', 'Asia/Tokyo', 'America/Toronto']) {
    assert.equal(isConsentRegionTimeZone(tz), false, tz);
    assert.equal(networkAdsAllowed(tz), true, tz);
  }
  for (const value of ['', null, undefined, 42]) assert.equal(networkAdsAllowed(value), true, 'an unknown zone keeps today\'s behavior');
});

test('the second ad position stays empty until a placement is named on purpose', async () => {
  const { BOTTOM_AD } = await import('../src/lib/adSlots.js');
  assert.equal(BOTTOM_AD, null, 'turning on a second ad is an owner decision: update this test in the same commit');
  const slot = fs.readFileSync(new URL('../src/components/ads/BottomAdSlot.jsx', import.meta.url), 'utf8');
  // Owner decision pending in PR 257: a sponsored page carries its one network
  // ad (the Native Banner) here at the end instead of after the answer, so a
  // page still has at most two commercial spots and the sponsor keeps spot one.
  assert.match(slot, /if \(sponsored\) return <AdsterraBanner [^>]*slot=\{slot\}/, 'a sponsored page carries its one network ad at the end');
  assert.match(slot, /if \(!BOTTOM_AD\) return null;/, 'no second request on an unsponsored page until a placement is named');
  const detail = fs.readFileSync(new URL('../src/pages/CrossingDetail.jsx', import.meta.url), 'utf8');
  assert.match(detail, /\{!sponsor && \([\s\S]{0,120}<AdsterraBanner[^>]*slot="crossing-native"/, 'never a network ad beside the sponsor in the first spot');
});

test('the share message carries the viewed lane, the other lanes and CBP\'s clock', () => {
  const crossing = {
    name: 'San Ysidro', port_status: 'Open',
    lanes: {
      passenger_standard: lane(140, 'At 5:00 pm PST'),
      passenger_ready: lane(120, 'At 5:00 pm PST'),
      passenger_sentri: lane(20, 'At 5:00 pm PST'),
      pedestrian_standard: lane(0, 'At 5:00 pm PST'),
    },
  };
  assert.equal(crossingShareText(crossing, 'passenger_standard', 'en'),
    'San Ysidro: 140 min, Standard passenger.\nReady Lane 120 · SENTRI 20 · Pedestrian 0 (min)\nCBP reported: At 5:00 pm PST');
  assert.equal(crossingShareText(crossing, 'passenger_sentri', 'es'),
    'San Ysidro: 20 min, SENTRI.\nAuto estándar 140 · Ready Lane 120 · Peatones 0 (min)\nReporte CBP: At 5:00 pm PST');
  assert.match(crossingShareText(crossing, 'passenger_standard', 'en', { older: true }), /\(older report\)$/);
});

test('no number is shared for a lane without a reported wait', () => {
  const base = { name: 'Tecate', port_status: 'Open', lanes: { passenger_standard: lane(10, 'At 5:00 pm PST') } };
  assert.equal(crossingShareText(base, 'passenger_sentri', 'en'), null, 'missing lane');
  assert.equal(crossingShareText({ ...base, port_status: 'Closed' }, 'passenger_standard', 'en'), null, 'closed port');
  assert.equal(crossingShareText({ ...base, lanes: { passenger_standard: { status: 'Update Pending', delay_minutes: 0, lanes_open: 1 } } }, 'passenger_standard', 'en'), null, 'pending stub');
  assert.equal(crossingShareText({ ...base, lanes: { passenger_standard: lane(15, 'At 5:00 pm PST', { lanes_open: 0 }) } }, 'passenger_standard', 'en'), null, 'no lanes open');
  // A lone lane sends no empty "other lanes" line.
  assert.equal(crossingShareText(base, 'passenger_standard', 'en'), 'Tecate: 10 min, Standard passenger.\nCBP reported: At 5:00 pm PST');
});

test('the home list places every crossing exactly once, west to east', () => {
  const { portToSlug } = buildSlugMap(feed.crossings);
  const states = groupCrossings(feed.crossings, portToSlug);
  const slugs = states.flatMap((s) => s.groups.flatMap((g) => g.rows.map((r) => r.slug)));
  assert.equal(slugs.length, feed.crossings.length, 'every crossing listed');
  assert.equal(new Set(slugs).size, slugs.length, 'none twice');
  assert.deepEqual(states.map((s) => s.state), STATE_ORDER);
  // Each city report's crossings sit together, under the state they are in.
  for (const city of REPORT_CITIES) {
    const group = states.flatMap((s) => s.groups).find((g) => g.city?.id === city.id);
    assert.ok(group, `${city.id} has a group`);
    assert.deepEqual(group.rows.map((r) => r.slug), city.crossings.map(([slug]) => slug));
  }
  assert.equal(states[0].groups[0].city.id, 'tijuana', 'the list starts at the Pacific');
  assert.equal(states.at(-1).groups.filter((g) => g.city).at(-1).city.id, 'matamoros', 'and ends at the Gulf');
});

test('filtering the home list drops empty states and groups', () => {
  const { portToSlug } = buildSlugMap(feed.crossings);
  const only = feed.crossings.filter((c) => ['250401', '260402'].includes(c.port_number));
  const states = groupCrossings(only, portToSlug);
  assert.deepEqual(states.map((s) => [s.state, s.groups.map((g) => g.city?.id), s.groups.flatMap((g) => g.rows.map((r) => r.slug))]),
    [['CA', ['tijuana'], ['san-ysidro']], ['AZ', ['nogales'], ['nogales-mariposa']]]);
  assert.deepEqual(groupCrossings([], portToSlug), []);
});

test('a saved crossing record is validated before the shell links to it', () => {
  assert.deepEqual(parseMyCrossing('{"port":"250401","slug":"san-ysidro","name":"San Ysidro","city":"tijuana"}'),
    { port: '250401', slug: 'san-ysidro', name: 'San Ysidro', city: 'tijuana' });
  assert.deepEqual(parseMyCrossing({ port: '250401', slug: 'san-ysidro' }), { port: '250401', slug: 'san-ysidro', name: '', city: null });
  for (const bad of [null, '', 'not json', '{}', '{"port":"25","slug":"san-ysidro"}', '{"port":"250401","slug":"../../evil"}', '{"port":"250401","slug":"https://example.com"}', '[]']) {
    assert.equal(parseMyCrossing(bad), null, String(bad));
  }
  assert.equal(parseMyCrossing('{"port":"250401","slug":"san-ysidro","city":"//x"}').city, null, 'a bad city is dropped, not followed');
});

test('one status scale: 15 and 45 minutes, with its own words for no report and older reports', () => {
  assert.deepEqual([0, 14, 15, 44, 45, 300].map((wait) => waitStatusKey(wait)), ['good', 'good', 'moderate', 'moderate', 'heavy', 'heavy']);
  assert.equal(waitStatusKey(null), 'unknown');
  assert.equal(waitStatusKey(undefined, { older: true }), 'unknown', 'no number is never "older"');
  assert.equal(waitStatusKey(0, { older: true }), 'older', 'an old zero is not shown as a light wait');
  assert.deepEqual(['good', 'moderate', 'heavy', 'unknown', 'older'].map((key) => [WAIT_STATUS[key].en, WAIT_STATUS[key].es]),
    [['Light', 'Corta'], ['Moderate', 'Moderada'], ['Heavy', 'Larga'], ['No report', 'Sin reporte'], ['Older report', 'Reporte anterior']]);
});

test('a missing wait says why, and a closed port wins over stale lane numbers', () => {
  const crossing = { port_status: 'Open', lanes: {
    a: { status: 'Lanes Closed', delay_minutes: null, lanes_open: null },
    b: { status: 'delay', delay_minutes: 15, lanes_open: 0 },
    c: { status: 'Update Pending', delay_minutes: 0, lanes_open: 1 },
    d: { status: 'N/A', delay_minutes: null },
  } };
  assert.deepEqual(['a', 'b', 'c', 'd', 'missing'].map((key) => missingWaitReason(crossing, key, 'en')),
    ['Lanes closed', 'Lanes closed', 'Update pending', 'No report', 'No report']);
  assert.equal(missingWaitReason(crossing, 'c', 'es'), 'Actualización pendiente');
  assert.equal(missingWaitReason({ ...crossing, port_status: 'Closed' }, 'c', 'en'), 'Closed');
  // CBP's own shape for a pending lane: zero open lanes and "Update Pending" (El Paso 240221, 2026-11-30).
  const pending = { port_status: 'Open', lanes: { passenger_standard: { status: 'Update Pending', delay_minutes: null, lanes_open: 0, update_time: null } } };
  assert.equal(missingWaitReason(pending, 'passenger_standard', 'en'), 'Update pending', 'a pending lane is not reported as closed');
});

test('each prerendered page preloads the route module App.jsx renders there', () => {
  const cases = {
    '/': ['Dashboard'], '/es/': ['Dashboard'],
    '/crossing/san-ysidro/': ['CrossingDetail'], '/cruce/san-ysidro/': ['CrossingDetail'],
    '/blog/': ['Blog'], '/blog/day-trips-from-el-paso/': ['BlogPost', 'day-trips-from-el-paso'],
    '/city/tijuana/': ['CityGuide'], '/ciudad/tijuana/': ['CityGuide'],
    '/best-time/': ['BestTime'], '/best-time/san-ysidro/': ['BestTime'],
    '/compare/san-ysidro-vs-otay-mesa/': ['Compare'], '/walk-or-drive/san-ysidro/': ['WalkOrDrive'],
    '/lane-flip/': ['LaneFlip'], '/lane-flip/otay-mesa/': ['LaneFlip'],
    '/embed/city/tijuana/': ['EmbedCity'], '/embed/san-ysidro/': ['Embed'],
    '/atlas/': ['Atlas'], '/es/atlas/': ['Atlas'], '/widget/': ['WidgetGuide'], '/es/widget/': ['WidgetGuide'],
    '/about/': ['About'], '/methodology/': ['Methodology'], '/metodologia/': ['Methodology'],
    '/privacy/': ['Privacy'], '/privacidad/': ['Privacy'], '/terms/': ['Legal'], '/terminos/': ['Legal'], '/disclosures/': ['Legal'], '/avisos/': ['Legal'], '/accessibility/': ['Legal'], '/accesibilidad/': ['Legal'], '/feature-your-business/': ['FeatureBusiness'], '/anunciate/': ['FeatureBusiness'],
    '/corridor/san-diego-tijuana/': [], '/snapshot/': [],
  };
  for (const [path, expected] of Object.entries(cases)) assert.deepEqual(routeModulesFor(path), expected, path);
  // Every module named above is still a lazy route in App.jsx.
  const app = fs.readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
  const named = new Set(Object.values(cases).map((modules) => modules[0]).filter(Boolean));
  for (const name of named) assert.match(app, new RegExp(`import\\('@/pages/${name}'\\)`), `${name} is lazy-loaded`);
});
