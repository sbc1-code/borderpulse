import assert from 'node:assert/strict';
import { sponsorFor, sponsorUrl, whatsappUrl } from '../src/lib/sponsors.js';
import { AUDIENCE, MEDIA_KIT_PATHS, SPONSOR_EMAIL } from '../src/lib/audience.js';

async function captureClicks(page) {
  await page.evaluate(() => {
    window.sponsorEvents = [];
    window.umami = { track: (event, data) => window.sponsorEvents.push({ event, data }) };
    // Exercise the actual handlers without opening WhatsApp, the clinic, or checkout.
    document.addEventListener('click', e => e.preventDefault(), true);
  });
}

export async function checkSponsorExample(page, baseUrl) {
  const placement = 'city-juarez-dental';
  const date = '2026-11-26';
  const sponsor = sponsorFor('juarez', 'dental', date);
  await page.clock.setFixedTime(new Date(date + 'T12:00:00Z'));
  for (const [lang, featurePath, cityPath, label] of [
    ['en', '/feature-your-business/', '/city/juarez/', 'Example sponsored listing'],
    ['es', '/anunciate/', '/ciudad/juarez/', 'Ejemplo de anuncio patrocinado'],
  ]) {
    await page.goto(new URL(featurePath, baseUrl).href);
    const example = page.getByRole('region', { name: label });
    await example.waitFor();
    const audience = AUDIENCE[lang];
    const section = page.getByRole('region', { name: audience.title });
    assert.deepEqual(await section.locator('dd').allTextContents(), audience.stats.map(stat => stat.value));
    for (const line of [audience.growth, audience.split, audience.note]) {
      assert.ok(await section.getByText(line, { exact: true }).isVisible(), `${featurePath} missing ${line}`);
    }
    assert.equal(await example.getByText(sponsor.name, { exact: true }).count(), 0);
    assert.equal(await example.locator('a, [data-sponsor], [tabindex="0"]').count(), 0);
    assert.equal(await example.getByRole('button').count(), 2);
    assert.equal(await example.getByRole('button', { disabled: true }).count(), 2);
    await captureClicks(page);
    await example.getByRole('heading').click();
    await example.getByRole('button').evaluateAll(buttons => buttons.forEach(button => button.click()));
    assert.deepEqual(await page.evaluate(() => window.sponsorEvents), []);

    const checkout = page.locator('#root a[href*="client_reference_id="]').first();
    const slot = new URL(await checkout.getAttribute('href')).searchParams.get('client_reference_id');
    assert.ok(slot);
    await checkout.click();
    assert.deepEqual(await page.evaluate(() => window.sponsorEvents), [{ event: 'sponsor-checkout', data: { slot } }]);

    // The sales page links its email and the static media kit, which sits outside
    // the sitemap, so the route smoke test does not reach it: assert it here.
    assert.ok(await page.locator(`#root a[href="mailto:${SPONSOR_EMAIL}"]`).count() >= 1);
    assert.equal(await page.locator(`#root a[href="${MEDIA_KIT_PATHS[lang]}"]`).count(), 1);
    const kit = await page.request.get(new URL(MEDIA_KIT_PATHS[lang], baseUrl).href);
    assert.equal(kit.status(), 200);
    const kitHtml = await kit.text();
    assert.ok(kitHtml.includes(`<html lang="${lang}">`), `${MEDIA_KIT_PATHS[lang]}: language`);
    assert.ok(kitHtml.includes(`mailto:${SPONSOR_EMAIL}`), `${MEDIA_KIT_PATHS[lang]}: contact`);

    await page.goto(new URL(cityPath, baseUrl).href);
    const card = page.locator(`#root [data-sponsor="${sponsor.id}"]`);
    await card.waitFor();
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
