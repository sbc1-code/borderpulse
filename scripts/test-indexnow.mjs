import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { INDEXNOW_ENDPOINT, INDEXNOW_KEY, payloads, pickUrls, sitemapEntries, submit } from './lib/indexnow.mjs';

const xml = `<urlset>
  <url><loc>https://borderpulse.com/</loc><lastmod>2026-12-04</lastmod></url>
  <url><loc>https://borderpulse.com/ciudad/juarez/</loc><lastmod>2026-12-04</lastmod></url>
  <url><loc>https://borderpulse.com/blog/old-post/</loc><lastmod>2026-11-01</lastmod></url>
  <url><loc>https://borderpulse.com/blog/new-post/</loc><lastmod>2026-12-03</lastmod></url>
  <url><loc>https://example.com/elsewhere/</loc><lastmod>2026-12-04</lastmod></url>
</urlset>`;

test('the key file is published and matches the key sent', () => {
  assert.match(INDEXNOW_KEY, /^[a-f0-9]{32}$/);
  assert.equal(fs.readFileSync(new URL(`../public/${INDEXNOW_KEY}.txt`, import.meta.url), 'utf8'), INDEXNOW_KEY);
});

test('reads only this site from the sitemap', () => {
  const entries = sitemapEntries(xml);
  assert.equal(entries.length, 4);
  assert.ok(entries.every(e => e.loc.startsWith('https://borderpulse.com/')));
});

test('daily run sends every page; pushes send only recent posts', () => {
  const entries = sitemapEntries(xml);
  assert.equal(pickUrls(entries, 'all').length, 4);
  assert.deepEqual(pickUrls(entries, 'posts', '2026-12-02'), ['https://borderpulse.com/blog/new-post/']);
  assert.throws(() => pickUrls(entries, 'everything'));
});

test('payload names the host and key location and batches at 10,000', () => {
  const urls = Array.from({ length: 10001 }, (_, i) => `https://borderpulse.com/p/${i}/`);
  const bodies = payloads(urls);
  assert.equal(bodies.length, 2);
  assert.equal(bodies[1].urlList.length, 1);
  assert.equal(bodies[0].host, 'borderpulse.com');
  assert.equal(bodies[0].keyLocation, `https://borderpulse.com/${INDEXNOW_KEY}.txt`);
});

test('a refused or failed ping is reported, never thrown', async () => {
  const calls = [];
  const ok = await submit(['https://borderpulse.com/'], { fetchImpl: async (url, init) => { calls.push([url, JSON.parse(init.body)]); return { status: 202 }; } });
  assert.deepEqual(ok, [{ count: 1, status: 202, ok: true }]);
  assert.equal(calls[0][0], INDEXNOW_ENDPOINT);
  assert.deepEqual(calls[0][1].urlList, ['https://borderpulse.com/']);
  const refused = await submit(['https://borderpulse.com/'], { fetchImpl: async () => ({ status: 403 }) });
  assert.equal(refused[0].ok, false);
  const failed = await submit(['https://borderpulse.com/'], { fetchImpl: async () => { throw new Error('offline'); } });
  assert.equal(failed[0].ok, false);
  assert.match(failed[0].error, /offline/);
});
