import assert from 'node:assert/strict';
import { sponsorFor, sponsorUrl, whatsappUrl } from '../src/lib/sponsors.js';

async function captureClicks(page) {
  await page.evaluate(() => {
    window.sponsorEvents = [];
    window.umami = { track: (event, data) => window.sponsorEvents.push({ event, data }) };
    // Exercise the actual handlers without opening WhatsApp or the clinic.
    document.addEventListener('click', e => e.preventDefault(), true);
  });
}

// The local business card on a city page works and is counted, the retired sales
// pages lead to the disclosures page, and nothing on the site is for sale.
export async function checkListingCards(page, baseUrl) {
  const placement = 'city-juarez-dental';
  const date = '2026-12-26';
  const sponsor = sponsorFor('juarez', 'dental', date);
  await page.clock.setFixedTime(new Date(date + 'T12:00:00Z'));
  for (const [lang, retired, target, cityPath, emptyCityPath] of [
    ['en', ['/feature-your-business/', '/media-kit/'], '/disclosures/', '/city/juarez/', '/city/nogales/'],
    ['es', ['/anunciate/', '/kit-de-medios/'], '/avisos/', '/ciudad/juarez/', '/ciudad/nogales/'],
  ]) {
    // vercel.json redirects these in production; the app routes cover other hosts.
    for (const route of retired) {
      await page.goto(new URL(route, baseUrl).href);
      await page.waitForURL(url => url.pathname === target);
      await page.locator('#root h1').first().waitFor();
    }

    await page.goto(new URL(emptyCityPath, baseUrl).href);
    await page.locator('#root h1').first().waitFor();
    await page.locator('#root footer').waitFor();
    assert.equal(await page.locator('#local-businesses').count(), 0, `${emptyCityPath}: no empty business section`);

    await page.goto(new URL(cityPath, baseUrl).href);
    const card = page.locator(`#root [data-sponsor="${sponsor.id}"]`);
    await card.waitFor();
    assert.equal(await page.locator('#root a[href*="stripe.com"]').count(), 0, `${cityPath}: nothing for sale`);
    await captureClicks(page);
    for (const href of [whatsappUrl(sponsor, lang), sponsorUrl(sponsor, placement)]) {
      await card.locator(`a[href="${href}"]`).click();
    }
    const events = await page.evaluate(() => window.sponsorEvents);
    assert.deepEqual(events.filter(e => e.event === 'sponsor-click'), ['whatsapp', 'site'].map(action => ({
      event: 'sponsor-click', data: { sponsor: sponsor.id, placement, action },
    })));
    // The card logs at most one view per page view; it may have fired before the stub was set.
    const views = events.filter(e => e.event === 'sponsor-view');
    assert.ok(views.length <= 1, `${cityPath}: ${views.length} card views`);
    for (const view of views) assert.deepEqual(view.data, { sponsor: sponsor.id, placement });
    assert.equal(events.length, 2 + views.length);
  }
}
