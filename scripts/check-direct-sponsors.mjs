import assert from 'node:assert/strict';
import { clinicPages } from '../src/lib/clinicPages.js';
import { CITY_SPLIT_GUIDES, activeSponsors, sponsorForGuide, sponsorForPort, sponsorsByCityForGuide } from '../src/lib/sponsors.js';

// Walk-or-drive pages keep their sponsor card even when CBP has no current
// pedestrian report (for example "Update Pending" around midnight).
function expectedListings(path) {
  const [, route, slug] = path.split('/');
  if (route === 'city' || route === 'ciudad') return activeSponsors().filter(s => s.city === slug);
  if (route === 'blog') {
    return CITY_SPLIT_GUIDES[slug] ? sponsorsByCityForGuide(slug) : [sponsorForGuide(slug)].filter(Boolean);
  }
  const port = { 'san-ysidro': '250401', 'el-paso-paso-del-norte-pdn': '240202' }[slug];
  return port ? [sponsorForPort(port)].filter(Boolean) : [];
}

export async function checkDirectSponsors(browser, baseUrl) {
  await checkClinicDocuments(browser, baseUrl);
  const paths = [
    '/', '/es/', '/crossing/san-ysidro/', '/cruce/san-ysidro/',
    '/blog/live-border-crossing-cameras/', '/blog/camaras-en-vivo-garitas-y-puentes/',
    '/city/tijuana/', '/best-time/san-ysidro/', '/compare/san-ysidro-vs-otay-mesa/', '/atlas/',
    '/crossing/el-paso-paso-del-norte-pdn/', '/cruce/el-paso-paso-del-norte-pdn/',
    '/best-time/el-paso-paso-del-norte-pdn/', '/walk-or-drive/el-paso-paso-del-norte-pdn/', '/ciudad/juarez/',
    '/blog/coming-back-from-juarez-to-el-paso/', '/blog/bringing-prescription-medication-back-from-mexico/',
  ];
  for (const mobile of [false, true]) {
    const context = await browser.newContext({
      viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
      isMobile: mobile, hasTouch: mobile, serviceWorkers: 'block',
      timezoneId: 'America/Los_Angeles',
    });
    const forbiddenRequests = [];
    let popupCount = 0;
    try {
      await context.route('**/*', route => {
        const request = route.request();
        const url = new URL(request.url());
        if (url.origin === baseUrl.origin) {
          if (url.pathname === '/api/ad-navigation') forbiddenRequests.push(url.pathname);
          return route.continue();
        }
        if (request.isNavigationRequest() ||
            (request.resourceType() === 'script' && url.hostname !== 'cloud.umami.is') ||
            /bauval\.org|profitableratecpmnetwork\.com|highperformanceformat\.com|googlesyndication\.com/.test(url.hostname)) {
          forbiddenRequests.push(url.href);
        }
        return route.abort('blockedbyclient');
      });
      const page = await context.newPage();
      page.on('popup', () => { popupCount += 1; });
      page.setDefaultTimeout(12000);
      for (const routePath of paths) {
        const url = new URL(routePath, baseUrl).href;
        await page.goto(url);
        await page.locator('#root header').first().waitFor();
        const heading = page.locator('#root h1').first();
        await heading.waitFor();
        // Atlas adds the selected corridor and port to its query string.
        const verifyLocation = () => {
          const current = new URL(page.url());
          assert.equal(current.origin, baseUrl.origin, routePath);
          assert.equal(current.pathname, routePath);
        };
        verifyLocation();
        // The page can shift as the live wait data arrives. Target the heading
        // itself so an unrelated navigation link cannot move under the pointer.
        await heading.evaluate(element => element.click());
        await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
        const cards = page.locator('[data-sponsor]');
        const expected = expectedListings(routePath);
        if (expected.length) {
          await cards.nth(expected.length - 1).waitFor().catch((error) => {
            throw new Error(`${routePath} (${mobile ? 'mobile' : 'desktop'}): expected ${expected.length} sponsor card(s), not all visible in time`, { cause: error });
          });
        }
        const ids = await cards.evaluateAll(items => items.map(el => el.dataset.sponsor));
        assert.deepEqual(ids.sort(), expected.map(s => s.id).sort(), routePath);
        for (const card of await cards.all()) {
          assert.ok(await card.locator('a[rel~="sponsored"]').count() > 0, routePath);
        }
        verifyLocation();
        assert.equal(await page.locator('[data-ad-slot="network"], .adsbygoogle').count(), 0, routePath);
      }
      assert.deepEqual(forbiddenRequests, []);
      assert.equal(popupCount, 0);
    } finally {
      await context.close();
    }
  }
  console.log('[sponsors] PASS: direct cards, empty placements, no network ads, popups or automatic exits on desktop/mobile');
}

// Ordinary app navigation keeps scripts alive. Verify the clinic boundary
// with a harmless marker instead of ever loading a live provider.
async function checkClinicDocuments(browser, baseUrl) {
  const ctx = await browser.newContext({ serviceWorkers: 'block', timezoneId: 'America/Los_Angeles' });
  const unexpected = [];
  try {
    await ctx.route('**/*', route => {
      const url = new URL(route.request().url());
      if (url.origin === baseUrl.origin) return route.continue();
      if (clinicPages.has(new URL(route.request().frame().url()).pathname.split('/')[2])) unexpected.push(url.hostname);
      if (url.hostname === 'cloud.umami.is') {
        return route.fulfill({ contentType: 'text/javascript', body: 'window.providerLoaded = true' });
      }
      return route.abort('blockedbyclient');
    });
    const page = await ctx.newPage();
    page.setDefaultTimeout(10000);
    for (const [home, slug] of [['/', 'medical-trip-to-juarez-from-el-paso'], ['/es/', 'viaje-medico-a-juarez-desde-el-paso']]) {
      await page.goto(new URL(home, baseUrl).href);
      await page.waitForFunction(() => window.providerLoaded);
      await page.locator(`#root a[href="/blog/${slug}/"]`).first().click();
      // The meta tag exists only in the fresh clinic document.
      await page.waitForFunction(() => document.querySelector('meta[name="clinic-page"]') && document.querySelector('#root article'));
      assert.equal(await page.evaluate(() => Boolean(window.providerLoaded)), false);
      assert.equal(await page.locator('[data-ad-slot="network"]').count(), 0);
      await page.locator(`#root article section a[href="${home}"]`).first().click();
      await page.waitForFunction(() => window.providerLoaded);
    }
    assert.deepEqual(unexpected, []);
  } finally {
    await ctx.close();
  }
}
