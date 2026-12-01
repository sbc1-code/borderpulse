import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import matter from 'gray-matter';
import { frontmatterSchema } from '../src/lib/blog-schema.js';
import { advisoryLeads, placesJsonLd } from '../src/lib/destinationGuides.js';
import { CITIES, TRIP_GUIDE_CORRIDORS, tripGuideCityForPort } from '../src/lib/sponsors.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const blogDir = path.join(root, 'src/content/blog');
const base = {
  title: 'Day trips', slug: 'day-trips', date: '2026-11-30', author: 'sebastian', pillar: 'traveler-tips', lang: 'en',
  description: 'Places worth a trip within about two hours of the crossing, with drive times, hours, costs and official sources.',
};
const mx = { name: 'Médanos de Samalayuca', url: 'https://www.gob.mx/conanp', country: 'MX', region: 'Chihuahua', lat: 31.3, lng: -106.5 };
const advisory = { state: 'Chihuahua', level: 3, checked: '2026-11-30', url: 'https://travel.state.gov/content/travel/en/traveladvisories/traveladvisories/mexico-travel-advisory.html' };

test('a place in Mexico requires the State Department advisory', () => {
  assert.equal(frontmatterSchema.safeParse({ ...base, places: [mx] }).success, false);
  assert.equal(frontmatterSchema.safeParse({ ...base, places: [mx], travelAdvisory: advisory }).success, true);
  assert.equal(frontmatterSchema.safeParse({ ...base, places: [mx], travelAdvisory: { ...advisory, url: 'https://example.com/' } }).success, false);
});

test('places become TouristAttraction items with coordinates', () => {
  const ld = placesJsonLd({ title: 'T', places: [mx] }, 'https://borderpulse.com/blog/x/');
  assert.equal(ld['@type'], 'ItemList');
  assert.equal(ld.itemListElement[0].item['@type'], 'TouristAttraction');
  assert.equal(ld.itemListElement[0].item.geo.latitude, 31.3);
  const noGeo = placesJsonLd({ title: 't', places: [{ ...mx, lat: undefined, lng: undefined }] }, 'https://x');
  assert.equal(noGeo.itemListElement[0].item.geo, undefined);
  assert.equal(placesJsonLd({ title: 'T' }, 'x'), null);
});

test('advisory must come before the first section', () => {
  const box = '<OfficialSource agency="U.S. Department of State" url="https://travel.state.gov/x">Level 3</OfficialSource>';
  assert.equal(advisoryLeads(`Intro\n\n${box}\n\n## Places`), true);
  assert.equal(advisoryLeads(`Intro\n\n## Places\n\n${box}`), false);
});

test('every published guide with a Mexico place leads with the advisory', () => {
  for (const file of fs.readdirSync(blogDir).filter((f) => f.endsWith('.mdx'))) {
    const { data, content } = matter(fs.readFileSync(path.join(blogDir, file), 'utf8'));
    const fm = frontmatterSchema.parse(data);
    if (!(fm.places || []).some((p) => p.country === 'MX')) continue;
    assert.ok(advisoryLeads(content), `${file} must open with the travel.state.gov advisory before its first section`);
  }
});

test('every linked trip guide exists in both languages', () => {
  for (const c of [...CITIES, ...TRIP_GUIDE_CORRIDORS]) {
    for (const side of Object.values(c.tripGuides || {})) {
      for (const lang of ['en', 'es']) {
        assert.ok(fs.existsSync(path.join(blogDir, `${side[lang]}.mdx`)), `${c.id}: missing ${side[lang]}.mdx`);
      }
    }
  }
});

test('crossing pages find guides for sponsor cities and guide-only corridors', () => {
  assert.equal(tripGuideCityForPort('240202').id, 'juarez');
  assert.equal(tripGuideCityForPort('230301').id, 'eagle-pass');
  assert.equal(tripGuideCityForPort('230503').tripGuides.us.en, 'day-trips-from-the-rio-grande-valley');
  assert.equal(tripGuideCityForPort('250401').tripGuides.mx.en, 'day-trips-from-tijuana');
  assert.equal(tripGuideCityForPort('250501').id, 'tecate');
  assert.equal(tripGuideCityForPort('250302').tripGuides.mx.en, 'day-trips-from-mexicali');
  assert.equal(tripGuideCityForPort('260801').tripGuides.us.en, 'day-trips-from-yuma');
  assert.equal(tripGuideCityForPort('250201').tripGuides.mx, undefined);
  assert.equal(tripGuideCityForPort('240801').tripGuides.us.en, 'day-trips-from-el-paso');
  assert.equal(tripGuideCityForPort('535503').tripGuides.us.en, 'day-trips-from-the-rio-grande-valley');
  assert.equal(tripGuideCityForPort('230402').tripGuides.us.en, 'day-trips-from-laredo');
  assert.equal(tripGuideCityForPort('230402').tripGuides.mx, undefined);
  assert.equal(tripGuideCityForPort('230404'), null);
  assert.equal(tripGuideCityForPort('230201').tripGuides.mx.en, 'day-trips-from-ciudad-acuna');
  assert.equal(tripGuideCityForPort('260201').tripGuides.mx.en, 'day-trips-from-sonoyta');
  assert.equal(tripGuideCityForPort('260101').tripGuides.mx.en, 'day-trips-from-agua-prieta');
  assert.equal(tripGuideCityForPort('260301').tripGuides.mx, undefined);
  assert.equal(tripGuideCityForPort('240301').tripGuides.us.en, 'day-trips-from-presidio');
  assert.equal(tripGuideCityForPort('240601').tripGuides.us.en, 'day-trips-from-columbus-new-mexico');
  assert.equal(tripGuideCityForPort('230701').tripGuides.us.en, 'day-trips-from-rio-grande-city-and-roma');
  assert.equal(tripGuideCityForPort('231001').tripGuides.us.es, 'paseos-de-un-dia-desde-rio-grande-city-y-roma');
  assert.equal(tripGuideCityForPort('231001').tripGuides.mx, undefined);
});
