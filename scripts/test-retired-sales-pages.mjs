// The sponsor sales pages and media kits were retired on Dec 26, 2026. Their
// URLs redirect, and no page, link, price or checkout for them comes back by accident.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const root = new URL('../', import.meta.url);
const read = file => fs.readFileSync(new URL(file, root), 'utf8');
const RETIRED = {
  '/feature-your-business': '/disclosures/', '/media-kit': '/disclosures/',
  '/anunciate': '/avisos/', '/kit-de-medios': '/avisos/',
};

test('retired URLs redirect permanently, in their own language, with and without a slash', () => {
  const { redirects } = JSON.parse(read('vercel.json'));
  const app = read('src/App.jsx');
  for (const [from, to] of Object.entries(RETIRED)) {
    for (const source of [from, `${from}/`]) {
      const rule = redirects.find(r => r.source === source);
      assert.ok(rule, source);
      assert.equal(rule.destination, to);
      assert.equal(rule.permanent, true);
    }
    assert.ok(app.includes(`path="${from}" element={<Navigate to="${to}" replace />}`), from);
  }
});

test('the app and its built HTML link no sales page and carry no checkout', () => {
  const sales = /buy\.stripe\.com|feature-your-business|anunciate|media-kit|kit-de-medios/;
  for (const dir of ['src/', 'dist/']) {
    if (!fs.existsSync(new URL(dir, root))) continue;
    for (const name of fs.readdirSync(new URL(dir, root), { recursive: true })) {
      if (!/\.(jsx?|mdx|html|xml|txt)$/.test(name)) continue;
      // The redirects themselves: App.jsx and the entry chunk it is built into.
      if (name === 'App.jsx' || /^assets\/index-[^/]+\.js$/.test(name)) continue;
      assert.ok(!sales.test(fs.readFileSync(new URL(dir + name, root), 'utf8')), dir + name);
    }
  }
});
