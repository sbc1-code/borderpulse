import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CITY_SPLIT_GUIDES, SPONSORS, sponsorForPort, sponsorForGuide, sponsorsByCityForGuide, sponsorUrl } from '../src/lib/sponsors.js';

const root = new URL('../', import.meta.url);
test('the public app and guides contain no network banners, diagnostics or redirect monitor', () => {
  const retired = /adsterra|bauval\.org|highperformanceformat\.com|profitableratecpmnetwork\.com|ad-slot-diagnostic|ad-navigation|InArticleAd|BottomAdSlot|DashboardAd|GoogleAdBanner|adsbygoogle/i;
  for (const directory of ['src/', 'api/', '.github/workflows/']) {
    const folder = new URL(directory, root);
    for (const name of fs.readdirSync(folder, { recursive: true })) {
      if (!/\.(jsx?|mdx|mjs|yml)$/.test(name)) continue;
      // Google's own files and its six mount points are checked below.
      if (['lib/googleAds.js', 'components/ads/GoogleAdBanner.jsx'].includes(name)) continue;
      let source = fs.readFileSync(new URL(name, folder), 'utf8');
      if (['pages/Dashboard.jsx', 'pages/CrossingDetail.jsx', 'pages/BlogPost.jsx', 'pages/Blog.jsx', 'pages/BestTime.jsx', 'pages/CityGuide.jsx'].includes(name)) source = source.replaceAll('GoogleAdBanner', '');
      assert.ok(!retired.test(source), directory + name);
    }
  }
  for (const name of ['.github/workflows/ad-navigation.yml', 'api/ad-navigation.js']) {
    assert.equal(fs.existsSync(new URL(name, root)), false);
  }
});

test('Google ads have one flag-gated spot per page, never beside a sponsor card', () => {
  const read = (name) => fs.readFileSync(new URL(name, root), 'utf8');
  for (const page of ['Dashboard', 'CrossingDetail', 'BlogPost', 'Blog', 'BestTime', 'CityGuide']) {
    const source = read(`src/pages/${page}.jsx`);
    assert.match(source, /const GoogleAdBanner = GOOGLE_ADS_ENABLED \? /, page);
    assert.equal(source.match(/<GoogleAdBanner\b/g).length, 1, page);
  }
  const dashboard = read('src/pages/Dashboard.jsx');
  const spot = dashboard.indexOf('<GoogleAdBanner');
  assert.ok(spot > dashboard.indexOf('<PopularCrossings') && spot < dashboard.indexOf('<AboutFooter'), 'home: bottom of the page');
  const crossing = read('src/pages/CrossingDetail.jsx');
  assert.match(crossing, /\{!sponsor && GoogleAdBanner && \(\s*<div className="order-4/, 'crossing: the sponsor card spot, only without a sponsor');
  const guide = read('src/pages/BlogPost.jsx');
  assert.match(guide, /GoogleAdBanner && guideTakesGoogleAd\(slug, fm\.tags\)/, 'guide: only where guideTakesGoogleAd allows');
  assert.ok(guide.indexOf('<GoogleAdBanner') > guide.indexOf('{Body && <Body />}'), 'guide: after the body');
  const best = read('src/pages/BestTime.jsx');
  assert.match(best, /GoogleAdBanner && !sponsorForPort\(crossing\.port_number\)/, 'best time: only without a card');
  assert.ok(best.indexOf('<GoogleAdBanner') > best.lastIndexOf('</footer>'), 'best time: bottom of the page');
  const city = read('src/pages/CityGuide.jsx');
  assert.match(city, /GoogleAdBanner && liveSponsors\.length === 0/, 'city: only without a card');
});

test('a guide with a card or a city block gets no Google ad; any other guide gets one', async () => {
  const { guideTakesGoogleAd } = await import('../src/lib/guideAds.js');
  const day = '2026-12-19';
  assert.equal(guideTakesGoogleAd('coming-back-from-juarez-to-el-paso', [], day), false, 'sponsored guide');
  assert.equal(guideTakesGoogleAd('bringing-prescription-medication-back-from-mexico', [], day), false, 'city block guide');
  assert.equal(guideTakesGoogleAd('any-guide', ['dental'], day), true, 'medical guide without a card (owner, 2026-12-28)');
  assert.equal(guideTakesGoogleAd('sentri-vs-global-entry', ['sentri'], day), true);
});

test('a direct listing keeps referral attribution and empty inventory has no fallback', () => {
  const day = '2026-12-17';
  const sponsor = sponsorForPort('240202', day);
  assert.equal(sponsor.id, 'constandse-dental');
  assert.equal(sponsorForGuide('coming-back-from-juarez-to-el-paso', day), sponsor);
  assert.equal(new URL(sponsorUrl(sponsor, 'crossing-el-paso-paso-del-norte-pdn')).searchParams.get('utm_medium'), 'sponsored');
  const tijuana = sponsorForPort('250401', '2026-12-19');
  assert.equal(tijuana.id, 'harbor-dental');
  assert.equal(sponsorForGuide('medical-trip-to-tijuana-from-san-diego', '2026-12-19'), tijuana);
  assert.equal(sponsorForPort('250401', '2026-12-18'), null);
  // The prescription guides split the dentists by city in one block, every day.
  for (const d of ['2026-12-20', '2026-12-21']) {
    for (const g of ['bringing-prescription-medication-back-from-mexico', 'traer-medicamentos-con-receta-de-mexico']) {
      assert.equal(sponsorForGuide(g, d), null);
      assert.deepEqual(sponsorsByCityForGuide(g, d).map(s => s.city), ['tijuana', 'juarez']);
    }
  }
  // Owner's rule: never two competing sponsors as separate cards on one guide.
  // A city-split guide groups them by city and carries no single card.
  for (const slug of Object.keys(CITY_SPLIT_GUIDES)) {
    assert.ok(!SPONSORS.some(s => s.guides?.includes(slug)), `${slug} is city-split and also has a single card`);
  }
  const seen = new Map();
  for (const s of SPONSORS) for (const g of s.guides || []) {
    const key = `${g}:${s.category}`;
    assert.ok(!seen.has(key), `${g} would show two ${s.category} sponsors: ${seen.get(key)} and ${s.id}`);
    seen.set(key, s.id);
  }
  assert.equal(sponsorForGuide('dentist-in-juarez-from-el-paso-new-mexico', '2026-12-20').id, 'constandse-dental');
  assert.equal(sponsorForPort('no-port', day), null);
  assert.equal(sponsorForGuide('no-guide', day), null);
});
