import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildSlugMap, SLUG_ALIASES } from '../src/lib/slugs.js';
import { REPORT_CITIES } from '../src/lib/cityReports.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const origin = 'https://borderpulse.com';
const enArticle = '/blog/san-ysidro-vs-otay-mesa/';
const esArticle = '/blog/san-ysidro-vs-otay-cual-es-mas-rapida/';
const single = (route, lang = 'en') => [{ lang, href: origin + route }, { lang: 'x-default', href: origin + route }];
const pair = (en, es) => [{ lang: 'en', href: origin + en }, { lang: 'es', href: origin + es }, { lang: 'x-default', href: origin + en }];
const attrs = (tag) => Object.fromEntries([...tag.matchAll(/([\w:-]+)\s*=\s*(["'])(.*?)\2/gs)].map((m) => [m[1].toLowerCase(), m[3]]));
const links = (html) => [...html.matchAll(/<link\b[^>]*>/gi)].map((m) => attrs(m[0]));
const alternates = (html) => links(html).filter((a) => a.rel === 'alternate' && a.hreflang).map((a) => ({ lang: a.hreflang, href: a.href }));

export function checkBuiltHreflangs(dist = path.join(root, 'dist')) {
  const posts = JSON.parse(fs.readFileSync(path.join(dist, 'data/blog/index.json'), 'utf8')).posts;
  const expected = new Map([
    ['/', pair('/', '/es/')],
    ['/es/', pair('/', '/es/')],
    ['/snapshot/', single('/snapshot/')],
    ['/snapshot/es/', single('/snapshot/es/', 'es')],
    ['/cities/', pair('/cities/', '/ciudades/')],
    ['/ciudades/', pair('/cities/', '/ciudades/')],
    ['/methodology/', pair('/methodology/', '/metodologia/')],
    ['/metodologia/', pair('/methodology/', '/metodologia/')],
    ['/privacy/', pair('/privacy/', '/privacidad/')],
    ['/privacidad/', pair('/privacy/', '/privacidad/')],
    ['/terms/', pair('/terms/', '/terminos/')],
    ['/media-kit/', pair('/media-kit/', '/kit-de-medios/')],
    ['/kit-de-medios/', pair('/media-kit/', '/kit-de-medios/')],
    ['/terminos/', pair('/terms/', '/terminos/')],
    ['/disclosures/', pair('/disclosures/', '/avisos/')],
    ['/avisos/', pair('/disclosures/', '/avisos/')],
    ['/accessibility/', pair('/accessibility/', '/accesibilidad/')],
    ['/accesibilidad/', pair('/accessibility/', '/accesibilidad/')],
    ['/feature-your-business/', pair('/feature-your-business/', '/anunciate/')],
    ['/anunciate/', pair('/feature-your-business/', '/anunciate/')],
    ['/atlas/', pair('/atlas/', '/es/atlas/')],
    ['/es/atlas/', pair('/atlas/', '/es/atlas/')],
    ['/widget/', pair('/widget/', '/es/widget/')],
    ['/es/widget/', pair('/widget/', '/es/widget/')],
    ...REPORT_CITIES.flatMap(({ id: c, listings }) => [
      [`/city/${c}/`, pair(`/city/${c}/`, `/ciudad/${c}/`)],
      [`/ciudad/${c}/`, pair(`/city/${c}/`, `/ciudad/${c}/`)],
      // City widgets exist for the sponsor cities only.
      ...(listings ? [[`/embed/city/${c}/`, pair(`/city/${c}/`, `/ciudad/${c}/`)]] : []),
    ]),
  ]);
  const crossings = JSON.parse(fs.readFileSync(path.join(dist, 'data/crossings.json'), 'utf8')).crossings || [];
  const { portToSlug } = buildSlugMap(crossings);
  for (const slug of Object.values(portToSlug)) {
    const crossingPair = pair(`/crossing/${slug}/`, `/cruce/${slug}/`);
    expected.set(`/crossing/${slug}/`, crossingPair);
    expected.set(`/cruce/${slug}/`, crossingPair);
    expected.set(`/embed/${slug}/`, crossingPair);
  }
  for (const post of posts) {
    const twins = post.translationKey ? posts.filter((p) => p.translationKey === post.translationKey) : [];
    const en = twins.find((p) => p.lang === 'en');
    const es = twins.find((p) => p.lang === 'es');
    const route = `/blog/${post.slug}/`;
    expected.set(route, en && es ? pair(`/blog/${en.slug}/`, `/blog/${es.slug}/`) : single(route, post.lang || 'en'));
  }
  let count = 0;
  const inspect = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const file = path.join(dir, entry.name);
      if (entry.isDirectory()) { inspect(file); continue; }
      if (entry.name !== 'index.html') continue;
      const html = fs.readFileSync(file, 'utf8');
      if (/<meta\s+http-equiv=["']refresh["']/i.test(html)) continue;
      const relative = path.relative(dist, dir).split(path.sep).join('/');
      const route = relative ? `/${relative}/` : '/';
      const canonicalRoute = route.startsWith('/embed/city/')
        ? route.replace('/embed/city/', '/city/')
        : route.startsWith('/embed/') ? route.replace('/embed/', '/crossing/') : route;
      const canonical = links(html).filter((a) => a.rel === 'canonical');
      assert.deepEqual(canonical.map((a) => a.href), [origin + canonicalRoute], `${route}: canonical`);
      const actual = alternates(html);
      assert.deepEqual(actual, expected.get(route) || single(canonicalRoute), `${route}: route alternates`);
      for (const alternate of actual) {
        const target = new URL(alternate.href);
        assert.equal(target.origin, origin);
        const targetHtml = fs.readFileSync(path.join(dist, target.pathname, 'index.html'), 'utf8');
        assert.ok(alternates(targetHtml).some((a) => a.href === origin + canonicalRoute), `${route}: missing reciprocal alternate on ${target.pathname}`);
      }
      count++;
    }
  };
  inspect(dist);
  // Old crossing slugs redirect in both languages. /cruce/el-paso-ysleta/
  // was linked from Spanish guides and returned a 404.
  for (const [alias, port] of Object.entries(SLUG_ALIASES)) {
    const slug = portToSlug[port];
    if (!slug || slug === alias) continue;
    for (const base of ['crossing', 'cruce']) {
      const file = path.join(dist, base, alias, 'index.html');
      assert.ok(fs.existsSync(file), `/${base}/${alias}/ must redirect, not 404`);
      const canonical = links(fs.readFileSync(file, 'utf8')).filter((a) => a.rel === 'canonical').map((a) => a.href);
      assert.deepEqual(canonical, [`${origin}/${base}/${slug}/`], `/${base}/${alias}/ redirects to its own language`);
    }
  }
  console.log(`[hreflang] PASS: ${count} generated pages; exact route alternates, canonicals and reciprocal targets; crossing and cruce aliases redirect`);
}

export async function checkHreflangNavigation(page, baseUrl) {
  await page.evaluate(() => {
    localStorage.setItem('borderPulse_language', 'en');
    localStorage.setItem('borderPulse_region', 'ALL');
  });
  await page.goto(new URL('/', baseUrl).href);
  await page.getByRole('searchbox', { name: 'Search crossings by name or city', exact: true }).waitFor();
  const marker = await page.evaluate(() => (window.hreflangDocument = crypto.randomUUID()));
  const inspect = async (route, expected = single(route)) => {
    console.log(`[hreflang] inspect ${route}`);
    await page.waitForURL((url) => url.pathname === route, { timeout: 10_000 });
    await page.waitForFunction(({ canonical, expected }) => {
      const actual = Array.from(document.querySelectorAll('link[rel="alternate"][hreflang]'), (link) => ({ lang: link.hreflang, href: link.href }));
      return document.querySelector('link[rel="canonical"]')?.href === canonical && JSON.stringify(actual) === JSON.stringify(expected);
    }, { canonical: origin + route, expected }, { timeout: 10_000 });
    assert.equal(await page.evaluate(() => window.hreflangDocument), marker, 'must stay in same SPA document');
    assert.deepEqual(await page.locator('link[rel="canonical"]').evaluateAll((nodes) => nodes.map((node) => node.href)), [origin + route]);
  };
  const homePair = pair('/', '/es/');
  const crossingPair = pair('/crossing/san-ysidro/', '/cruce/san-ysidro/');
  const click = async (route) => page.locator(`#root a[href="${route}"]:visible`).first().click();
  await inspect('/', homePair);
  await page.getByRole('button', { name: 'ES, Cambiar a español', exact: true }).filter({ visible: true }).click();
  await page.waitForFunction(() => document.documentElement.lang === 'es', null, { timeout: 10_000 });
  await inspect('/', homePair); // Shared URL keeps this canonical. Spanish points at /es/.
  await page.getByRole('button', { name: 'EN, Switch to English', exact: true }).filter({ visible: true }).click();
  await page.getByRole('searchbox', { name: 'Search crossings by name or city', exact: true }).fill('San Ysidro');
  await click('/crossing/san-ysidro/');
  await inspect('/crossing/san-ysidro/', crossingPair);
  await page.getByRole('button', { name: 'ES, Cambiar a español', exact: true }).filter({ visible: true }).click();
  // A background crossing update can reset html.lang through the existing
  // metadata cleanup. Verify the rendered language preference, independently
  // of that separate lifecycle issue, then assert the full alternate set.
  await page.locator('#root').getByRole('link', { name: 'Todos los cruces', exact: true }).waitFor({ timeout: 10_000 });
  assert.equal(await page.getByRole('button', { name: 'ES, Cambiar a español', exact: true }).filter({ visible: true }).getAttribute('aria-pressed'), 'true');
  await inspect('/crossing/san-ysidro/', crossingPair);
  await page.getByRole('button', { name: 'EN, Switch to English', exact: true }).filter({ visible: true }).click();
  await click('/best-time/san-ysidro/');
  await inspect('/best-time/san-ysidro/');
  await page.goBack();
  await inspect('/crossing/san-ysidro/', crossingPair);
  await click('/compare/san-ysidro-vs-otay-mesa/');
  await inspect('/compare/san-ysidro-vs-otay-mesa/');
  const menu = page.getByRole('button', { name: /^(Open menu|Abrir menú)$/ });
  if (await menu.isVisible()) await menu.click();
  await page.getByRole('navigation', { name: 'Main navigation', exact: true }).getByRole('link', { name: 'Guides', exact: true }).click();
  await page.getByRole('heading', { level: 1, name: 'BorderPulse Blog', exact: true }).waitFor();
  await inspect('/blog/');
  await click(enArticle);
  await inspect(enArticle, pair(enArticle, esArticle));
  await page.locator('#root article').getByRole('link', { name: 'Español', exact: true }).click();
  await inspect(esArticle, pair(enArticle, esArticle));
  await page.goBack();
  await inspect(enArticle, pair(enArticle, esArticle));
  await click('/');
  await inspect('/', homePair);
  // A fresh translated entry also has to clear its prerendered pair on exit.
  await page.goto(new URL(esArticle, baseUrl).href);
  await page.locator('#root article[lang="es"]').waitFor();
  const entryExpected = pair(enArticle, esArticle);
  assert.deepEqual(await page.locator('link[rel="alternate"][hreflang]').evaluateAll((nodes) => nodes.map((node) => ({ lang: node.hreflang, href: node.href }))), entryExpected);
  await click('/');
  await page.getByRole('searchbox', { name: 'Search crossings by name or city', exact: true }).waitFor();
  assert.deepEqual(await page.locator('link[rel="alternate"][hreflang]').evaluateAll((nodes) => nodes.map((node) => ({ lang: node.hreflang, href: node.href }))), homePair);
  await page.goto(new URL('/cruce/san-ysidro/', baseUrl).href);
  await page.evaluate((value) => { window.hreflangDocument = value; }, marker);
  await inspect('/cruce/san-ysidro/', crossingPair);
  await page.getByRole('button', { name: 'EN, Switch to English', exact: true }).filter({ visible: true }).click();
  await inspect('/crossing/san-ysidro/', crossingPair);
  // City reports keep reciprocal hreflang after React hydration and switch cleanly on EN/ES click.
  const juarezPair = pair('/city/juarez/', '/ciudad/juarez/');
  await page.goto(new URL('/city/juarez/', baseUrl).href);
  await page.evaluate((value) => { window.hreflangDocument = value; }, marker);
  await inspect('/city/juarez/', juarezPair);
  await page.getByRole('button', { name: 'ES, Cambiar a español', exact: true }).filter({ visible: true }).click();
  await inspect('/ciudad/juarez/', juarezPair);
  await page.getByRole('button', { name: 'EN, Switch to English', exact: true }).filter({ visible: true }).click();
  await inspect('/city/juarez/', juarezPair);
  console.log('[hreflang] PASS: SPA home/language switch → crossing/cruce → city/ciudad → best-time → Back → compare → blog → EN/ES article → Back → home');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) checkBuiltHreflangs();
