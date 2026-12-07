// Laredo's four bridges show the City of Laredo's still images on the page,
// and their search names replace the "Laredo - Bridge I" fallback (2026-12-03).
import test from 'node:test';
import assert from 'node:assert/strict';
import { cameraSourceFor, camerasFor } from '../src/lib/cameras.js';
import { crossingSearchTitle, crossingSearchHeading } from '../src/lib/crossingSeo.js';
import { snapshotHtml } from './lib/crossing-snapshot-html.mjs';

const LAREDO = { '230401': 'bridge1', '230402': 'bridge2', '230403': 'bridge3', '230404': 'bridge4' };

test('each Laredo bridge has two official still views, labeled Laredo side and Mexico side like the city page', () => {
  for (const [port, prefix] of Object.entries(LAREDO)) {
    const source = cameraSourceFor(port);
    assert.equal(source.owner, 'City of Laredo');
    assert.equal(source.stills, true);
    const cams = camerasFor(port);
    assert.equal(cams.length, 2, port);
    for (const cam of cams) {
      const url = new URL(cam.imageUrl);
      assert.equal(url.hostname, 'www.openlaredo.com');
      assert.match(url.pathname, new RegExp(`^/bridge/BridgeWebCamStills/${prefix}(US|MEX|Mex)\\.jpg$`));
      assert.ok(cam.en && cam.es);
    }
  }
});

test('Laredo bridge titles lead with the bridge name and say cameras', () => {
  const crossing = { port_number: '230402', port_name: 'Laredo', crossing_name: 'Bridge II', name: 'Laredo - Bridge II' };
  const kind = cameraSourceFor('230402').kind;
  assert.equal(crossingSearchTitle(crossing, 'en', kind), 'Laredo International Bridge 2 wait times today & cameras | Border Pulse');
  assert.equal(crossingSearchTitle(crossing, 'es', kind), 'Tiempos de espera en el Puente Internacional 2 (Nuevo Laredo) hoy y cámaras | Border Pulse');
  assert.equal(crossingSearchHeading(crossing, 'en'), 'Laredo International Bridge 2 wait times');
});

test('the prerendered Laredo page carries the still images for crawlers, in both languages', () => {
  const crossing = { port_number: '230401', port_name: 'Laredo', crossing_name: 'Bridge I', name: 'Laredo - Bridge I', hours: '24 hrs/day', lanes: {} };
  const slugs = new Map([['230401', 'laredo-bridge-i']]);
  const en = snapshotHtml([crossing], slugs, '2026-12-03T22:00:00Z', true, { lang: 'en' });
  assert.match(en, /<img src="https:\/\/www\.openlaredo\.com\/bridge\/BridgeWebCamStills\/bridge1US\.jpg"/);
  assert.match(en, /alt="Laredo International Bridge 1: Laredo side"/);
  assert.match(en, /Bridge cameras: still images from the City of Laredo/);
  const es = snapshotHtml([crossing], slugs, '2026-12-03T22:00:00Z', true, { lang: 'es' });
  assert.match(es, /Lado de México/);
});
