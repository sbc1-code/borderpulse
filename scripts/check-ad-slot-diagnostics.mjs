import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ADSTERRA_ENABLED } from '../src/lib/adSlots.js';
import { clinicPages } from '../src/lib/clinicPages.js';

const containerSelector = '[id="container-180a8c300ca7dd92be799ce6c11cd06a"]';
const nativeScript = 'https://bauval.org/21/180a8c300ca7dd92be799ce6c11cd06a';
const mockCreative = `
(() => {
  const slot = document.querySelector(${JSON.stringify(containerSelector)});
  const fixture = document.createElement('div');
  fixture.dataset.testid = 'mock-ad-slot';
  fixture.textContent = 'Local diagnostic fixture';
  fixture.style.cssText = 'width:280px;height:120px;background:#e2e8f0;color:#334155;display:grid;place-items:center';
  slot.appendChild(fixture);
})();
`;

async function checkSuppressedAds(browser, baseUrl, reason) {
  const paths = [
    '/', '/es/', '/crossing/san-ysidro/', '/cruce/san-ysidro/',
    '/blog/live-border-crossing-cameras/', '/blog/camaras-en-vivo-garitas-y-puentes/',
    '/city/tijuana/', '/best-time/san-ysidro/',
  ];
  for (const mobile of [false, true]) {
    const context = await browser.newContext({
      viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
      isMobile: mobile, hasTouch: mobile, serviceWorkers: 'block',
      timezoneId: reason === 'region' ? 'Europe/Madrid' : reason === 'unknown' ? 'UTC' : 'America/Los_Angeles',
    });
    const forbiddenRequests = [];
    let popupCount = 0;
    try {
      await context.addInitScript((signal) => {
        if (signal === 'opt-out') localStorage.setItem('borderPulse_adOptOut', '1');
        if (signal === 'blocked') Object.defineProperty(window, 'localStorage', {
          configurable: true, get() { throw new DOMException('Blocked storage', 'SecurityError'); },
        });
        if (signal === 'gpc') Object.defineProperty(navigator, 'globalPrivacyControl', { value: true });
        if (signal === 'unsupported') Object.defineProperty(window, 'NavigateEvent', { value: undefined });
      }, reason);
      await context.route('**/*', route => {
        const request = route.request();
        const url = new URL(request.url());
        if (url.origin === baseUrl.origin) return route.continue();
        if (request.isNavigationRequest() || /bauval\.org|profitableratecpmnetwork\.com|highperformanceformat\.com|googlesyndication\.com/.test(url.hostname)) {
          forbiddenRequests.push(url.href);
        }
        return route.abort('blockedbyclient');
      });
      const page = await context.newPage();
      page.on('popup', () => { popupCount += 1; });
      for (const routePath of (reason === 'pause' ? paths : ['/'])) {
        const url = new URL(routePath, baseUrl).href;
        await page.goto(url);
        const heading = page.locator('#root h1').first();
        await heading.waitFor();
        await heading.click();
        assert.equal(page.url(), url);
        assert.equal(await page.locator('[data-ad-slot="network"], .adsbygoogle').count(), 0, routePath);
      }
      assert.deepEqual(forbiddenRequests, []);
      assert.equal(popupCount, 0);
    } finally {
      await context.close();
    }
  }
  console.log(`[ad-slots] PASS: no network ads, popups or off-site navigation on desktop/mobile (${reason})`);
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
      if (url.hostname === 'cloud.umami.is' || url.href === nativeScript) {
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
      await page.locator('#cr-name').waitFor();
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

// All ad code, destinations and warnings in this test stay in the test browser.
export async function checkAutomaticExits(browser, baseUrl) {
  for (const mobile of [false, true]) {
    const ctx = await browser.newContext({
      viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
      isMobile: mobile, hasTouch: mobile, serviceWorkers: 'block', timezoneId: 'America/Los_Angeles',
    });
    const exits = [];
    const warnings = [];
    try {
      await ctx.route('**/*', route => {
        const req = route.request();
        const url = new URL(req.url());
        if (url.href === nativeScript) return route.fulfill({
          contentType: 'text/javascript',
          body: "location.replace('https://example.invalid/first'); window.testAdRan = true;",
        });
        if (url.pathname === '/api/ad-navigation') {
          warnings.push(req.postData());
          return route.fulfill({ status: 204 });
        }
        if (url.origin === baseUrl.origin) return route.continue();
        if (req.isNavigationRequest()) exits.push(url.pathname);
        if (url.href === 'https://example.invalid/chosen') {
          return route.fulfill({ contentType: 'text/html', body: '<h1>Test destination</h1>' });
        }
        return route.abort('blockedbyclient');
      });
      const page = await ctx.newPage();
      page.setDefaultTimeout(12000);
      const warned = page.waitForRequest(req => new URL(req.url()).pathname === '/api/ad-navigation');
      await page.goto(baseUrl.href);
      await warned;
      await page.waitForFunction(() => window.testAdRan);
      assert.deepEqual(exits, []);
      await page.evaluate(() => {
        location.assign('https://example.invalid/repeat');
        const a = document.createElement('a');
        a.href = 'https://example.invalid/chosen';
        a.textContent = 'Open external test page';
        document.body.prepend(a);
      });
      await page.getByText('Open external test page', { exact: true }).click();
      await page.getByRole('heading', { name: 'Test destination' }).waitFor();
      assert.deepEqual(warnings, [null]);
      assert.deepEqual(exits, ['/chosen']);
    } finally { await ctx.close(); }
  }
  console.log('[ad-slots] PASS: two scripted jumps blocked, one warning, deliberate link allowed on both sizes');
}

// All non-local traffic is intercepted. The provider script is either aborted
// or replaced with inert local text, never fetched; no live ads or clicks.
export async function checkAdSlotDiagnostics(browser, baseUrl) {
  await checkClinicDocuments(browser, baseUrl);
  if (!ADSTERRA_ENABLED) return checkSuppressedAds(browser, baseUrl, 'pause');
  for (const reason of ['opt-out', 'gpc', 'region', 'unknown', 'blocked', 'unsupported']) {
    await checkSuppressedAds(browser, baseUrl, reason);
  }
  await checkAutomaticExits(browser, baseUrl);
  for (const mobile of [false, true]) {
    for (const language of ['en', 'es']) {
      for (const outcome of ['ready', 'error']) {
        const context = await browser.newContext({
          viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
          isMobile: mobile, hasTouch: mobile, serviceWorkers: 'block', timezoneId: 'America/Los_Angeles',
        });
        let adRequests = 0;
        const pageErrors = [];
        try {
          await context.addInitScript((lang) => {
            localStorage.setItem('borderPulse_language', lang);
            window.adDiagnosticEvents = [];
            window.umami = { track: (event, data) => {
              if (event === 'ad-slot-diagnostic') window.adDiagnosticEvents.push(data);
            } };
          }, language);
          await context.route('**/*', async (route) => {
            const url = new URL(route.request().url());
            if (url.href === nativeScript) {
              adRequests += 1;
              if (outcome === 'ready') await route.fulfill({ contentType: 'text/javascript', body: mockCreative });
              else await route.abort('blockedbyclient');
            } else if (url.origin === baseUrl.origin) await route.continue();
            else await route.abort('blockedbyclient');
          });
          const page = await context.newPage();
          page.on('pageerror', (error) => pageErrors.push(error.message));
          await page.goto(new URL('/', baseUrl).href);
          await page.waitForFunction((state) => window.adDiagnosticEvents.some(e => e.state === state),
            outcome === 'ready' ? 'script-ready' : 'script-error');
          const slot = page.locator(containerSelector);
          const disclosure = page.getByRole('link', {
            name: language === 'en' ? 'Privacy details' : 'Detalles de privacidad', exact: true,
          });
          assert.equal(await disclosure.getAttribute('href'), language === 'en'
            ? '/privacy/#advertising' : '/privacidad/#advertising');
          const script = page.locator(`${containerSelector} + script`);
          assert.equal(await script.count(), 1);
          assert.equal(await script.getAttribute('src'), nativeScript);
          assert.equal(await script.getAttribute('fetchpriority'), 'high');
          assert.equal(await script.getAttribute('data-cfasync'), 'false');
          assert.equal(await script.evaluate(el => el.async), true);
          if (outcome === 'ready') {
            await page.getByTestId('mock-ad-slot').waitFor();
            await slot.scrollIntoViewIfNeeded();
            await page.waitForFunction(() => window.adDiagnosticEvents.some(e => e.state === 'slot-visible'));
            // Mutations and repeated viewport transitions must not inflate the
            // lifetime's three structural diagnostics or reload the ad script.
            // Also verify oversized third-party creatives cannot cause horizontal overflow.
            await page.evaluate((selector) => {
              const wide = document.createElement('div');
              wide.style.cssText = 'width:992px;min-width:992px;height:1px';
              document.querySelector(selector).appendChild(wide);
            }, containerSelector);
            await page.evaluate(() => window.scrollTo(0, 0));
            await slot.scrollIntoViewIfNeeded();
            await page.evaluate((lang) => window.dispatchEvent(new StorageEvent('storage', {
              key: 'borderPulse_language', newValue: lang === 'en' ? 'es' : 'en',
            })), language);
            await page.getByRole('link', {
              name: language === 'en' ? 'Detalles de privacidad' : 'Privacy details', exact: true,
            }).waitFor();
            await page.evaluate((lang) => window.dispatchEvent(new StorageEvent('storage', {
              key: 'borderPulse_language', newValue: lang,
            })), language);
            await disclosure.waitFor();
          } else {
            await disclosure.scrollIntoViewIfNeeded();
            assert.equal(await slot.locator('*').count(), 0);
          }
          await page.waitForTimeout(100);
          const expected = outcome === 'ready'
            ? ['container-populated', 'script-ready', 'slot-visible'] : ['script-error'];
          let events = await page.evaluate(() => window.adDiagnosticEvents);
          assert.deepEqual(events.map(e => e.state).sort(), expected.sort());
          assert.ok(events.every(e => Object.keys(e).sort().join(',') === 'slot,state'
            && e.slot === 'dashboard-native'), 'payload must contain only the two fixed enums');
          assert.equal(adRequests, 1, 'one original ad-script attempt per mount, no retries');
          assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
          if (process.env.AD_SLOT_QA_SCREENSHOTS) {
            fs.mkdirSync(process.env.AD_SLOT_QA_SCREENSHOTS, { recursive: true });
            await page.screenshot({ path: path.join(process.env.AD_SLOT_QA_SCREENSHOTS,
              `${mobile ? 'mobile' : 'desktop'}-${language}-${outcome}.png`) });
          }
          // Leaving and returning creates a new legitimate mount; callbacks
          // from the old detached script must not survive route cleanup.
          await page.evaluate((selector) => {
            window.detachedAdScript = document.querySelector(selector).nextElementSibling;
          }, containerSelector);
          await page.locator('a[href="/about/"]').filter({ visible: true }).first().click();
          await page.waitForURL(url => url.pathname === '/about/');
          await slot.waitFor({ state: 'detached' });
          await page.evaluate(() => {
            window.detachedAdScript.dispatchEvent(new Event('load'));
            window.detachedAdScript.dispatchEvent(new Event('error'));
          });
          assert.equal((await page.evaluate(() => window.adDiagnosticEvents)).length, expected.length);
          await page.goBack();
          await page.waitForFunction((state) => window.adDiagnosticEvents.filter(e => e.state === state).length === 2,
            outcome === 'ready' ? 'script-ready' : 'script-error');
          if (outcome === 'ready') {
            await page.locator(containerSelector).scrollIntoViewIfNeeded();
            await page.waitForFunction(() => window.adDiagnosticEvents.filter(e => e.state === 'slot-visible').length === 2);
          }
          events = await page.evaluate(() => window.adDiagnosticEvents);
          assert.deepEqual(events.map(e => e.state).sort(), [...expected, ...expected].sort());
          assert.equal(adRequests, 2, 'Back gets only the existing new-mount script attempt');
          assert.deepEqual(pageErrors, []);
        } finally {
          await context.close();
        }
      }
    }
  }
  console.log('[ad-slots] PASS: desktop/mobile EN/ES mocked success/error, fixed payloads, rerenders, cleanup and Back; all external traffic intercepted');
}
