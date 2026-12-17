// Terms, disclosures, accessibility, the privacy additions and the
// "do not sell or share" switch. Run with: node --test scripts/test-legal-pages.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { LEGAL_PAGES, LEGAL_ROUTES, legalPage, LEGAL_LINK_LABELS, OPERATOR } from '../src/lib/legalPages.js';
import { privacyRightsSections, privacyParagraphs, PRIVACY_UPDATED } from '../src/lib/privacyParagraphs.js';
import { adOptOutReason, saleOptOut, globalPrivacyControl, setAdOptOut, AD_OPT_OUT_KEY } from '../src/lib/adChoice.js';
import { isMedicalGuide } from '../src/lib/medicalGuide.js';
import { PREPARED_LEGAL_TEXT } from '../src/lib/preparedLegalText.js';

const root = new URL('..', import.meta.url).pathname;
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const allText = (value) => JSON.stringify(value);

test('every legal page has English and Spanish twins with the same sections', () => {
  for (const [key, page] of Object.entries(LEGAL_PAGES)) {
    const ids = { en: page.en.sections.map((s) => s.id), es: page.es.sections.map((s) => s.id) };
    assert.deepEqual(ids.es, ids.en, `${key} sections match`);
    assert.equal(new Set(ids.en).size, ids.en.length, `${key} section ids are unique`);
    for (const lang of ['en', 'es']) {
      const c = page[lang];
      assert.ok(c.title.endsWith('| BorderPulse'), `${key} ${lang} title`);
      assert.ok(c.description.length >= 70 && c.description.length <= 200, `${key} ${lang} description length ${c.description.length}`);
      for (const s of c.sections) assert.ok(s.heading && s.paragraphs.length > 0, `${key} ${lang} ${s.id}`);
      page.en.sections.forEach((s, i) => assert.equal(c.sections[i].paragraphs.length, s.paragraphs.length, `${key} ${lang} ${s.id} paragraph count`));
    }
  }
});

test('legal routes are unique, end with a slash and are lazy routes in App.jsx', () => {
  const paths = LEGAL_ROUTES.map((r) => r.path);
  assert.equal(new Set(paths).size, paths.length);
  const app = read('src/App.jsx');
  for (const route of LEGAL_ROUTES) {
    assert.match(route.path, /^\/[a-z-]+\/$/);
    assert.match(app, new RegExp(`path="${route.path.slice(0, -1)}" element={<Legal page="${route.key}" lang="${route.lang}" />}`));
    assert.equal(legalPage(route.key, route.lang).twin, route.twin);
  }
  assert.equal(legalPage('nope'), null);
});

test('footer links every legal page in both languages', () => {
  const layout = read('src/Layout.jsx');
  for (const page of Object.values(LEGAL_PAGES)) {
    for (const lang of ['en', 'es']) assert.ok(layout.includes(`'${page.paths[lang]}'`), `Layout links ${page.paths[lang]}`);
  }
  assert.ok(layout.includes("'/privacy/#do-not-sell'") && layout.includes("'/privacidad/#do-not-sell'"));
  for (const lang of ['en', 'es']) {
    for (const label of Object.values(LEGAL_LINK_LABELS[lang])) assert.ok(layout.includes(`'${label}'`), `Layout label ${label}`);
  }
});

test('Spanish copy calls the wait la línea and the text has no em dashes', () => {
  const es = allText(Object.values(LEGAL_PAGES).map((p) => p.es)) + allText(privacyRightsSections('es'));
  assert.match(es, /la línea/);
  const everything = allText(LEGAL_PAGES) + allText(privacyRightsSections('en')) + es + allText(PREPARED_LEGAL_TEXT);
  assert.doesNotMatch(everything, /—/, 'no em dashes');
});

test('no compliance certifications or safety claims', () => {
  const text = allText(LEGAL_PAGES) + allText(privacyRightsSections('en')) + allText(privacyRightsSections('es'));
  assert.doesNotMatch(text, /\b(certified|compliant|WCAG 2\.\d AA conforman|GDPR[- ]compliant|is safe)\b/i);
  assert.doesNotMatch(text, /\bwe will\b|\bwe never\b/i, 'describe what runs today');
});

test('privacy additions have twins, and the old no-opt-out sentence is gone', () => {
  const en = privacyRightsSections('en');
  const es = privacyRightsSections('es');
  assert.deepEqual(es.map((s) => s.id), en.map((s) => s.id));
  for (const id of ['us-state-rights', 'do-not-sell', 'europe', 'retention', 'children', 'requests', 'changes']) {
    assert.ok(en.some((s) => s.id === id), id);
  }
  en.forEach((s, i) => assert.equal(es[i].paragraphs.length, s.paragraphs.length, s.id));
  assert.match(privacyParagraphs('en').sponsorships, /without loading ad network scripts/);
  assert.match(privacyParagraphs('es').sponsorships, /sin cargar código de redes publicitarias/);
  for (const lang of ['en', 'es']) {
    assert.match(allText(privacyRightsSections(lang)), /Global Privacy Control/);
    assert.doesNotMatch(allText(privacyParagraphs(lang)) + allText(privacyRightsSections(lang)), /adsterra/i);
  }
  assert.ok(read('src/pages/Privacy.jsx').includes("section.id === 'do-not-sell' && <AdOptOut"));
});

test('page analytics exclude URL queries and fragments and respect Do Not Track', () => {
  const tag = read('index.html').match(/<script[^>]+cloud\.umami\.is[^>]+>/)?.[0];
  for (const name of ['exclude-search', 'exclude-hash', 'do-not-track']) {
    assert.ok(tag?.includes(`data-${name}="true"`), name);
  }
});

test('the opt-out switch and Global Privacy Control keep the ad scripts off', () => {
  const store = new Map();
  globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  };
  try {
    assert.equal(adOptOutReason({ nav: {} }), null);
    assert.equal(saleOptOut({ nav: {} }), false);
    assert.equal(adOptOutReason({ nav: { globalPrivacyControl: true } }), 'gpc');
    assert.equal(globalPrivacyControl({ globalPrivacyControl: 'true' }), false, 'only a real true counts');
    assert.equal(setAdOptOut(true), true);
    assert.equal(store.get(AD_OPT_OUT_KEY), '1');
    assert.equal(adOptOutReason({ nav: {} }), 'button');
    assert.equal(adOptOutReason({ nav: { globalPrivacyControl: true } }), 'gpc', 'GPC wins');
    setAdOptOut(false);
    assert.equal(store.has(AD_OPT_OUT_KEY), false);
    assert.equal(saleOptOut({ nav: {} }), false);
    globalThis.localStorage.setItem = () => { throw new Error('blocked'); };
    assert.equal(setAdOptOut(true), false);
    assert.equal(adOptOutReason({ nav: {} }), 'unavailable');
    assert.equal(saleOptOut({ nav: {} }), true);
    assert.equal(setAdOptOut(false), true);
    globalThis.localStorage.getItem = () => { throw new Error('blocked'); };
    assert.equal(saleOptOut({ nav: {} }), true);
    assert.equal(adOptOutReason({ nav: { globalPrivacyControl: true } }), 'gpc');
  } finally {
    delete globalThis.localStorage;
  }
  assert.equal(globalPrivacyControl({ get globalPrivacyControl() { throw new Error('blocked'); } }), false);
  assert.match(read('src/components/ads/GoogleAdBanner.jsx'), /saleOptOut\(\)/);
});

test('medical guides are recognised by tag', () => {
  assert.equal(isMedicalGuide(['juarez', 'medical-tourism']), true);
  assert.equal(isMedicalGuide(['turismo-medico']), true);
  assert.equal(isMedicalGuide(['prescriptions']), true);
  assert.equal(isMedicalGuide(['tijuana', 'sentri']), false);
  assert.equal(isMedicalGuide(undefined), false);
});

test('prepared text is not rendered anywhere yet', () => {
  const files = [];
  const walk = (dir) => {
    for (const entry of fs.readdirSync(path.join(root, dir), { withFileTypes: true })) {
      const rel = path.join(dir, entry.name);
      if (entry.isDirectory()) { if (entry.name !== 'node_modules') walk(rel); }
      else if (/\.(jsx?|mjs|mdx)$/.test(entry.name)) files.push(rel);
    }
  };
  walk('src');
  walk('scripts');
  const importers = files.filter((f) => !f.endsWith('preparedLegalText.js') && !f.endsWith('test-legal-pages.mjs') && read(f).includes('preparedLegalText'));
  assert.deepEqual(importers, []);
  for (const key of ['paidAccess', 'alertsConsent']) assert.equal(PREPARED_LEGAL_TEXT[key].status, 'draft');
});

test('the operator and its mailing address appear on every legal page, the privacy notice and the footer', () => {
  const street = '5708 Hollister Ave Suite A PMB 1042, Goleta, CA 93117';
  assert.ok(OPERATOR.address.startsWith(street) && OPERATOR.addressEs.startsWith(street));
  for (const [key, page] of Object.entries(LEGAL_PAGES)) {
    for (const lang of ['en', 'es']) {
      const text = allText(page[lang]);
      assert.ok(text.includes(OPERATOR.name) && text.includes(street), `${key} ${lang} names the operator and address`);
    }
  }
  for (const lang of ['en', 'es']) {
    const operator = privacyRightsSections(lang).find((s) => s.id === 'operator');
    assert.ok(operator && allText(operator).includes(street), `privacy ${lang} operator section`);
    assert.ok(privacyRightsSections(lang).some((s) => s.id === 'health-data'), `privacy ${lang} health data section`);
  }
  const layout = read('src/Layout.jsx');
  assert.equal(layout.split(street).length - 1, 2, 'footer names the operator in both languages');
  assert.doesNotMatch(layout, /digito\.technology/i, 'operator line, not a cross-promotion link (DECISIONS 2026-08-16)');
  assert.doesNotMatch(allText(LEGAL_PAGES) + allText(privacyRightsSections('en')), /\bLLC\b|\bInc\.?\b|Corporation/, 'no entity type until the owner confirms one');
  for (const file of ['src/pages/Privacy.jsx', 'scripts/prerender.mjs']) assert.match(read(file), /PRIVACY_UPDATED\[/, `${file} uses the shared privacy date`);
  assert.match(PRIVACY_UPDATED.en, /^Updated: /);
});
