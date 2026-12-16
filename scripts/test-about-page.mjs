// The About page: what the site is, where the data comes from, who runs it,
// how it is paid for and how to reach it, in both languages, in the React page
// and in the prerendered HTML. Ad reviewers and readers look for these.
// Run with: node --test scripts/test-about-page.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ABOUT_CONTENT, ABOUT_CONTACT, aboutContent } from '../src/lib/aboutContent.js';

const root = new URL('..', import.meta.url).pathname;
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

test('English and Spanish have the same sections, including who runs it and contact', () => {
  const ids = (lang) => ABOUT_CONTENT[lang].sections.map((s) => s.id);
  assert.deepEqual(ids('es'), ids('en'));
  for (const id of ['what', 'data', 'who', 'funding', 'contact']) assert.ok(ids('en').includes(id), id);
  ABOUT_CONTENT.en.sections.forEach((s, i) => assert.equal(ABOUT_CONTENT.es.sections[i].paragraphs.length, s.paragraphs.length, s.id));
  assert.equal(ABOUT_CONTENT.es.links.length, ABOUT_CONTENT.en.links.length);
  assert.equal(aboutContent('fr'), ABOUT_CONTENT.en);
});

test('contact names the email, the operator and the mailing address in both languages', () => {
  for (const lang of ['en', 'es']) {
    const contact = ABOUT_CONTENT[lang].sections.find((s) => s.id === 'contact').paragraphs.join(' ');
    assert.ok(contact.includes(ABOUT_CONTACT.email), lang);
    assert.ok(contact.includes(ABOUT_CONTACT.operator), lang);
    assert.ok(contact.includes('5708 Hollister Ave Suite A PMB 1042, Goleta, CA 93117'), lang);
  }
});

test('describes today, no promises, no em dashes, no entity type, Spanish says la línea', () => {
  const all = JSON.stringify(ABOUT_CONTENT);
  assert.doesNotMatch(all, /—/);
  assert.doesNotMatch(all, /\bwe will\b|\bwe never\b|\bguarantee/i);
  assert.doesNotMatch(all, /\bLLC\b|\bInc\.?\b/);
  assert.match(JSON.stringify(ABOUT_CONTENT.es), /la línea/);
});

test('the page and the prerender both read the shared text; the footer links contact', () => {
  assert.match(read('src/pages/About.jsx'), /aboutContent\(language\)/);
  assert.match(read('scripts/prerender.mjs'), /aboutContent\('en'\)/);
  const layout = read('src/Layout.jsx');
  assert.ok(layout.includes("'/about/#contact'"));
  assert.ok(layout.includes("contact: 'Contact'") && layout.includes("contact: 'Contacto'"));
});
