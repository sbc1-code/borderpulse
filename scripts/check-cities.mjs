// The Cities button opens the list of every city, with or without a saved
// crossing, and each city on it opens its own report.
import assert from 'node:assert/strict';
import { REPORT_CITY_LINKS } from '../src/lib/reportCityLinks.js';
import { cityReportMeta, reportCityById } from '../src/lib/cityReports.js';

export async function checkCities(browser, baseUrl) {
  const url = (path) => new URL(path, baseUrl).href;
  for (const { lang, home, list, button, viewport } of [
    { lang: 'en', home: '/', list: '/cities/', button: 'Cities', viewport: { width: 1280, height: 900 } },
    { lang: 'es', home: '/es/', list: '/ciudades/', button: 'Ciudades', viewport: { width: 390, height: 844 } },
  ]) {
    const context = await browser.newContext({ viewport, serviceWorkers: 'block' });
    try {
      const page = await context.newPage();
      const openList = async () => {
        await page.locator('nav:visible').getByRole('link', { name: button, exact: true }).first().click();
        await page.waitForURL(url(list));
        await page.getByTestId('cities-list').waitFor();
      };
      await page.goto(url(home));
      await openList();
      // A saved crossing used to turn the button into a link to its one city.
      await page.evaluate(() => localStorage.setItem('borderPulse_myCrossing', JSON.stringify({ port: '250401', slug: 'san-ysidro', name: 'San Ysidro', city: 'tijuana' })));
      await page.goto(url(home));
      await openList();
      const hrefs = await page.getByTestId('cities-list').getByRole('link').evaluateAll((links) => links.map((a) => a.getAttribute('href')));
      const base = lang === 'es' ? 'ciudad' : 'city';
      assert.deepEqual(hrefs, REPORT_CITY_LINKS.map((city) => `/${base}/${city.id}/`), `${list} lists every city`);
      for (const [i, { id }] of REPORT_CITY_LINKS.entries()) {
        await page.getByTestId('cities-list').getByRole('link').nth(i).click();
        await page.waitForURL(url(hrefs[i]));
        await page.getByRole('heading', { level: 1, name: cityReportMeta(reportCityById(id), lang).h1, exact: true }).waitFor();
        await openList();
      }
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      assert.ok(overflow <= 0, `${list} fits ${viewport.width}px`);
    } finally {
      await context.close();
    }
  }
  console.log('[cities] the Cities button lists every city and each one opens its own report');
}
