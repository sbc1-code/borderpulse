import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { snapshotHtml, snapshotDocument, injectSnapshot } from './lib/crossing-snapshot-html.mjs';
import { crossingDisplayName, crossingSearchTerms } from '../src/lib/crossingNames.js';
import { PORT_SEARCH_TERMS } from '../src/lib/sisterCitySearch.js';
import { crossingSearchDescription, crossingSearchHeading, crossingSearchTitle } from '../src/lib/crossingSeo.js';
import { getCrossingCoords } from '../src/lib/geo.js';
import { mapAppLinks } from '../src/lib/mapLinks.js';
import { hasPedestrianLane } from '../src/lib/crossingAvailability.js';
import { buildSlugMap, SLUG_ALIASES } from '../src/lib/slugs.js';
import { COMPARE_PAIRS } from '../src/lib/comparePairs.js';

const crossing = { port_number: '240202', name: 'El Paso - Paso Del Norte (PDN)',
  hours: '24 hrs/day', port_status: 'Open', lanes: { passenger_standard: { status: 'No Delay', lanes_open: 1, delay_minutes: 0, update_time: 'At 6:00 pm MDT' } } };
const slugs = { '240202': 'el-paso-paso-del-norte-pdn' };
const stamp = '2026-10-13T20:00:00.000Z';

test('visible snapshot preserves zero, report clock, original retrieval and useful navigation', () => {
  const html = snapshotHtml([crossing], slugs, stamp);
  assert.match(html, /<h1>US–Mexico border wait times<\/h1>/);
  assert.match(html, /0 min/);
  assert.match(html, /At 6:00 pm MDT/);
  assert.match(html, new RegExp(stamp.replaceAll('.', '\\.')));
  assert.match(html, /published snapshot, not a live feed/);
  assert.match(html, /href="\/\?area=el-paso-juarez"/);
  assert.match(html, /href="\/crossing\/el-paso-paso-del-norte-pdn\/"/);
  assert.doesNotMatch(html, /aria-hidden|inert|left:-9999|display:none/);
});
test('closure overrides retained numbers; missing reports are not zero', () => {
  assert.match(snapshotHtml([{ ...crossing, port_status: 'Closed' }], slugs, stamp), /Closed in this snapshot/);
  assert.doesNotMatch(snapshotHtml([{ ...crossing, lanes: {} }], slugs, stamp), /0 min/);
  assert.match(snapshotHtml([{ ...crossing, lanes: {} }], slugs, stamp), /No standard-lane report/);
});
test('single-crossing snapshot has local name and an official camera path', () => {
  const html = snapshotHtml([crossing], slugs, stamp, true);
  assert.match(html, /Santa Fe Bridge \(Paso del Norte\) El Paso wait times/);
  assert.match(html, /puentesfronterizos.gob.mx\/camaras-en-vivo.php/);
  assert.doesNotMatch(html, /Choose a crossing area/);
});
test('top crossings use the names searchers use, with the Mexican twin city', () => {
  const otay = { port_number: '250601', name: 'Otay Mesa', hours: '24 hrs/day' };
  assert.match(crossingSearchTitle(otay, 'en', 'approach'), /^Otay Mesa \(Tijuana\) border wait times today & road cameras/);
  // The Spanish camera words would push this title past 60 characters, so they drop and "hoy" stays.
  assert.equal(crossingSearchTitle(otay, 'es', 'approach'), 'Fila y tiempo de espera en la garita de Otay (Tijuana) hoy');
  const luke = { port_number: '260201', name: 'Lukeville', hours: '6 am-8 pm' };
  assert.equal(crossingSearchHeading(luke, 'en'), 'Lukeville (Sonoyta) border wait times');
  assert.match(crossingSearchDescription(luke, 'en', { bestHour: 7 }), /^Current Lukeville \(Sonoyta\) wait time from CBP, by lane, posted hours 6 am-8 pm\. .*around 7 AM\.$/);
  assert.match(crossingSearchDescription(luke, 'es'), /^Fila y tiempo de espera actual en Lukeville \(Sonoyta\)/);
  const bota = { port_number: '240201', name: 'El Paso - Bridge of the Americas (BOTA)', hours: '24 hrs/day' };
  assert.equal(crossingSearchHeading(bota, 'en'), 'Bridge of the Americas (BOTA) El Paso-Juárez wait times');
  assert.match(crossingSearchDescription(bota, 'en'), /open 24 hours/);
  const html = snapshotHtml([luke], { '260201': 'lukeville' }, stamp, true);
  assert.match(html, /<h1>Lukeville \(Sonoyta\) border wait times<\/h1>/);
  assert.match(html, /published CBP northbound report for Lukeville \(Sonoyta\).*\(6 am-8 pm\)/);
  assert.doesNotMatch(html, /\blive page\b/);
});
test('San Diego camera metadata and snapshots identify U.S. roads rather than the Mexico queue', () => {
  const port = { ...crossing, port_number: '250401', name: 'San Ysidro' };
  const html = snapshotHtml([port], { '250401': 'san-ysidro' }, stamp, true);
  assert.match(html, /cwwp2.dot.ca.gov/);
  assert.match(html, /U.S. road approaches, not the inspection queue/);
  assert.doesNotMatch(html, /Fideicomiso|puentesfronterizos/);
  assert.match(crossingSearchTitle(port, 'en', 'approach'), /road cameras/);
  assert.match(crossingSearchTitle(port, 'es', 'approach'), /cámaras viales/);
  assert.match(crossingSearchTitle(port, 'en', 'external'), /camera sources/);
});
test('feed values are escaped and cannot inject active HTML', () => {
  const html = snapshotHtml([{ ...crossing, name: '<script>bad</script>', port_number: 'unknown', hours: '<img src=x>' }], { unknown: 'safe' }, stamp, true);
  assert.doesNotMatch(html, /<script>|<img/);
  assert.match(html, /&lt;script&gt;/);
});
test('spanish home snapshot names reported waits and stays inside the language entry', () => {
  const html = snapshotHtml([crossing], slugs, stamp, false, { lang: 'es' });
  assert.match(html, /<h1>Tiempos de espera en la frontera EE\.UU\.-México<\/h1>/);
  assert.match(html, /instantánea publicada, no un feed en vivo/);
  assert.match(html, /href="\/es\/\?area=el-paso-juarez"/);
  assert.match(html, /Espera reportada/);
  assert.doesNotMatch(html, /—/);
});
test('the no-JS home can show a fresher snapshot frame without removing the packaged copy', () => {
  const html = injectSnapshot('<html><body><div id="root"></div></body></html>', '<main>Packaged</main>', { refresh: true, lang: 'en' });
  assert.match(html, /<iframe src="\/snapshot\/" title="Published snapshot of reported border waits"/);
  assert.match(html, /#bp-baked-snapshot\{display:none !important\}/);
  assert.match(html, /<div id="bp-baked-snapshot"><main>Packaged<\/main><\/div>/);
  const document = snapshotDocument({ fetched_at: stamp, crossings: [crossing] }, { lang: 'es', framed: true });
  assert.match(document, /noindex/);
  assert.match(document, /href="https:\/\/borderpulse.com\/snapshot\/es\/"/);
  assert.match(document, /target="_top"/);
  assert.match(document, /instantánea publicada, no un feed en vivo/);
});
test('snapshot mounts in the visible React root, and rejects a non-empty target', () => {
  const html = injectSnapshot('<html><body><div id="root"></div></body></html>', '<main>Report</main>');
  assert.match(html, /<div id="root"><main>Report<\/main><\/div>/);
  assert.throws(() => injectSnapshot('<div id="root">existing</div>', ''), /empty React root/);
});
test('local naming helps search without changing official identity or canonical slug', () => {
  assert.equal(crossing.name, 'El Paso - Paso Del Norte (PDN)');
  assert.match(crossingDisplayName(crossing), /Santa Fe/);
  assert.equal(crossingDisplayName({ port_number: '250401', name: 'San Ysidro' }), 'San Ysidro');
  assert.ok(crossingSearchTerms({ port_number: '240201', name: 'BOTA' }).includes('puente libre'));
  assert.ok(crossingSearchTerms({ port_number: '240801', name: 'Santa Teresa' }).includes('san jeronimo'));
  assert.ok(crossingSearchTerms({ port_number: '250401', name: 'San Ysidro' }, PORT_SEARCH_TERMS).includes('tijuana'));
  assert.ok(crossingSearchTerms({ port_number: '250302', name: 'Calexico - West' }, PORT_SEARCH_TERMS).includes('mexicali'));
  assert.ok(crossingSearchTerms({ port_number: '230501', name: 'Hidalgo/Pharr - Hidalgo' }, PORT_SEARCH_TERMS).includes('reynosa'));
  assert.ok(crossingSearchTerms({ port_number: '535504', name: 'Brownsville - Gateway' }, PORT_SEARCH_TERMS).includes('matamoros'));
  assert.ok(crossingSearchTerms({ port_number: '230401', name: 'Laredo - Bridge I' }, PORT_SEARCH_TERMS).includes('nuevo laredo'));
  assert.ok(crossingSearchTerms({ port_number: '260201', name: 'Lukeville' }, PORT_SEARCH_TERMS).includes('rocky point'));
  assert.ok(crossingSearchTerms({ port_number: '260201', name: 'Lukeville' }, PORT_SEARCH_TERMS).includes('puerto penasco'));
  // Long names keep "today"/"hoy" and drop the camera words before passing 60 characters.
  assert.match(crossingSearchTitle(crossing, 'en', true), /wait times today/);
  assert.match(crossingSearchTitle(crossing, 'es', true), / hoy/);
  assert.equal(crossingSearchTitle({ port_number: '250501', name: 'Tecate' }, 'en', true), 'Tecate border wait times today & cameras | BorderPulse');
});
test('mapAppLinks generates Google Maps, Apple Maps, and Waze URLs and respects withheld ports', () => {
  const links = mapAppLinks(32.5437, -117.0287, 'San Ysidro');
  assert.equal(links.length, 3);
  assert.deepEqual(links.map((l) => l.name), ['Google Maps', 'Apple Maps', 'Waze']);
  assert.equal(links[0].href, 'https://www.google.com/maps/search/?api=1&query=32.5437%2C-117.0287');
  assert.equal(links[1].href, 'https://maps.apple.com/?ll=32.5437%2C-117.0287&q=San%20Ysidro');
  assert.equal(links[2].href, 'https://waze.com/ul?ll=32.5437%2C-117.0287&navigate=yes');
  assert.deepEqual(mapAppLinks(null, undefined), []);
  assert.equal(getCrossingCoords({ port_number: '240221' }), null);
});
test('built homepage and every crossing page contain their own useful visible snapshot', () => {
  if (!fs.existsSync('dist/index.html')) return;
  assert.match(fs.readFileSync('dist/index.html', 'utf8'), /data-prerender="crossing-snapshot"/);
  assert.match(fs.readFileSync('dist/index.html', 'utf8'), /aria-label="All border crossings" aria-hidden="true" inert/);
  const doc = JSON.parse(fs.readFileSync('public/data/crossings.json', 'utf8'));
  for (const prefix of ['crossing', 'cruce']) {
    for (const dir of fs.readdirSync(`dist/${prefix}`)) {
      const html = fs.readFileSync(`dist/${prefix}/${dir}/index.html`, 'utf8');
      if (html.includes('http-equiv="refresh"')) continue;
      assert.match(html, /data-prerender="crossing-snapshot"/, `${prefix}/${dir}`);
      assert.match(html, new RegExp(doc.fetched_at.replaceAll('.', '\\.')), `${prefix}/${dir}`);
      if (prefix === 'crossing') {
        assert.doesNotMatch(html, /<h1>US–Mexico border wait times<\/h1>/, `${prefix}/${dir}`);
      } else {
        assert.match(html, /<html[^>]*\blang="es"/, `${prefix}/${dir}`);
        assert.doesNotMatch(html, /<h1>Tiempos de espera en la frontera EE\.UU\.-México<\/h1>/, `${prefix}/${dir}`);
      }
    }
  }
  assert.doesNotMatch(fs.readFileSync('dist/privacy/index.html', 'utf8'), /data-prerender="crossing-snapshot"/);
});

test('every comparison URL in the crossing catalog has a direct canonical destination', () => {
  if (!fs.existsSync('dist/index.html')) return;
  const { crossings } = JSON.parse(fs.readFileSync('dist/data/crossings.json', 'utf8'));
  const { portToSlug } = buildSlugMap(crossings);
  const sitemap = fs.readFileSync('dist/sitemap.xml', 'utf8');
  const check = (route, target) => {
    const html = fs.readFileSync(path.join('dist', route, 'index.html'), 'utf8');
    const redirect = route !== target;
    assert.ok(html.includes(`rel="canonical" href="https://borderpulse.com${target}"`), route);
    assert.equal(sitemap.includes(`<loc>https://borderpulse.com${route}</loc>`), !redirect, route);
    assert.ok(sitemap.includes(`<loc>https://borderpulse.com${target}</loc>`), target);
    assert.equal(html.includes('http-equiv="refresh"'), redirect, route);
    assert.equal(html.includes('noindex'), redirect, route);
    if (redirect) assert.ok(html.includes(`content="0; url=${target}"`), route);
  };
  for (const crossing of crossings) {
    const slug = portToSlug[crossing.port_number];
    const route = `/walk-or-drive/${slug}/`;
    const target = hasPedestrianLane(crossing) ? route : `/crossing/${slug}/`;
    check(route, target);
    for (const [alias, port] of Object.entries(SLUG_ALIASES)) {
      if (port === crossing.port_number) check(`/walk-or-drive/${alias}/`, target);
    }
  }
  for (const [a, b] of COMPARE_PAIRS) {
    const route = `/compare/${a}-vs-${b}/`;
    check(route, route);
  }
  check('/compare/el-paso-paso-del-norte-pdn-vs-el-paso-ysleta/', '/compare/el-paso-paso-del-norte-pdn-vs-ysleta/');
});

test('verified routes persist and other comparisons recover when pedestrian reports return', () => {
  const root = fileURLToPath(new URL('../', import.meta.url));
  const temporary = fs.mkdtempSync(path.join(os.tmpdir(), 'bp-capability-build-'));
  const snapshots = JSON.parse(fs.readFileSync(new URL('./fixtures/walk-drive-capability.json', import.meta.url)));
  const permanent = [
    'https://borderpulse.com/walk-or-drive/progreso-progreso-international-bridge/',
    'https://borderpulse.com/walk-or-drive/santa-teresa-santa-teresa-port-of-entry/',
  ];
  try {
    for (const dir of ['src/lib', 'src/components/utils', 'src/components/blog', 'scripts/lib']) {
      fs.cpSync(path.join(root, dir), path.join(temporary, dir), { recursive: true });
    }
    for (const file of ['scripts/build-sitemap.mjs', 'scripts/prerender.mjs']) {
      fs.copyFileSync(path.join(root, file), path.join(temporary, file));
    }
    fs.symlinkSync(path.join(root, 'node_modules'), path.join(temporary, 'node_modules'));
    fs.writeFileSync(path.join(temporary, 'package.json'), '{"type":"module"}');
    fs.mkdirSync(path.join(temporary, 'public/data'), { recursive: true });
    const unavailable = { ...snapshots[1], crossings: snapshots[1].crossings.map(c => ({ ...c, port_status: 'Closed', lanes: {} })) };
    const active = { status: 'No Delay', delay_minutes: 0, lanes_open: 1 };
    for (const [snapshot, lane] of [[snapshots[0], active], [snapshots[1], { status: 'N/A' }], [unavailable, null], [snapshots[0], active]]) {
      fs.rmSync(path.join(temporary, 'dist'), { recursive: true, force: true });
      fs.mkdirSync(path.join(temporary, 'dist'));
      fs.copyFileSync(path.join(root, 'index.html'), path.join(temporary, 'dist/index.html'));
      // Donna is a different port; these two source-backed exceptions must not
      // create a pedestrian route there merely because its name says Progreso.
      const data = { ...snapshot, crossings: [...snapshot.crossings,
        { port_number: '230902', name: 'Progreso - Donna International Bridge', lanes: {} },
        { port_number: '260802', name: 'San Luis - San Luis II', lanes: { pedestrian_standard: lane } },
        { port_number: '231001', name: 'Roma', lanes: { pedestrian_standard: lane } }] };
      fs.writeFileSync(path.join(temporary, 'public/data/crossings.json'), JSON.stringify(data));
      for (const script of ['scripts/build-sitemap.mjs', 'scripts/prerender.mjs']) {
        execFileSync(process.execPath, [script], { cwd: temporary, stdio: 'pipe' });
      }
      const sitemap = [...fs.readFileSync(path.join(temporary, 'public/sitemap.xml'), 'utf8')
        .matchAll(/<loc>([^<]+\/walk-or-drive\/[^<]+)<\/loc>/g)].map(m => m[1]).sort();
      const expected = [...permanent];
      for (const slug of ['san-luis-san-luis-ii', 'roma']) {
        if (lane === active) expected.push(`https://borderpulse.com/walk-or-drive/${slug}/`);
        const target = `/${lane === active ? 'walk-or-drive' : 'crossing'}/${slug}/`;
        const html = fs.readFileSync(path.join(temporary, 'dist/walk-or-drive', slug, 'index.html'), 'utf8');
        assert.equal(html.includes('http-equiv="refresh"'), lane !== active, slug);
        assert.ok(html.includes(`rel="canonical" href="https://borderpulse.com${target}"`), slug);
        if (slug === 'roma') {
          const alias = fs.readFileSync(path.join(temporary, 'dist/walk-or-drive/roma-texas/index.html'), 'utf8');
          assert.ok(alias.includes(`content="0; url=${target}"`), 'legacy alias goes directly to the available page');
        }
      }
      expected.sort();
      assert.deepEqual(sitemap, expected, snapshot.sourceCommit);
      const donna = fs.readFileSync(path.join(temporary, 'dist/walk-or-drive/progreso-donna-international-bridge/index.html'), 'utf8');
      assert.match(donna, /name="robots" content="noindex, follow"/);
      assert.ok(donna.includes('http-equiv="refresh" content="0; url=/crossing/progreso-donna-international-bridge/"'));
      assert.ok(donna.includes('rel="canonical" href="https://borderpulse.com/crossing/progreso-donna-international-bridge/"'));
      assert.ok(donna.includes('href="/crossing/progreso-donna-international-bridge/">Progreso - Donna International Bridge report</a>'));
      assert.ok(!fs.existsSync(path.join(temporary, 'dist/walk-or-drive/del-rio')), 'never point at an absent crossing');
      const generated = fs.readdirSync(path.join(temporary, 'dist/walk-or-drive')).flatMap(slug => {
        const html = fs.readFileSync(path.join(temporary, 'dist/walk-or-drive', slug, 'index.html'), 'utf8');
        if (/http-equiv="refresh"/.test(html)) return [];
        const url = `https://borderpulse.com/walk-or-drive/${slug}/`;
        assert.ok(html.includes(`<link rel="canonical" href="${url}"`), 'page keeps its own canonical');
        return [url];
      }).sort();
      assert.deepEqual(generated, expected, 'no missing, extra or leftover prerender pages');
    }
  } finally {
    fs.rmSync(temporary, { recursive: true, force: true });
  }
});
