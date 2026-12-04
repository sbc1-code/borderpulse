// IndexNow tells Bing, Yandex, Naver, Seznam and Yep that pages changed, so
// they recrawl within minutes instead of days. Google does not use it; it reads
// the sitemap. The key is public by design: search engines fetch
// https://borderpulse.com/<key>.txt and check it matches what we send.
export const INDEXNOW_KEY = '1e5a9059e8fa255fa2cfad22864c930c';
export const INDEXNOW_ENDPOINT = 'https://api.indexnow.org/indexnow';
const HOST = 'borderpulse.com';
const BATCH = 10000; // IndexNow's limit per request.

// <loc> and <lastmod> for each <url> in a sitemap.
export function sitemapEntries(xml) {
  return [...String(xml).matchAll(/<url>([\s\S]*?)<\/url>/g)].map(([, block]) => ({
    loc: block.match(/<loc>([^<]+)<\/loc>/)?.[1]?.trim() || null,
    lastmod: block.match(/<lastmod>([^<]+)<\/lastmod>/)?.[1]?.trim() || null,
  })).filter(e => e.loc && new URL(e.loc).host === HOST);
}

// "all": every page, for the once-a-day run, since crossing, city and ranking
// pages change with the data. "posts": only blog posts dated or updated on or
// after `since`, for code pushes, where everything else waits for the daily run.
export function pickUrls(entries, mode = 'all', since = null) {
  if (mode === 'all') return [...new Set(entries.map(e => e.loc))];
  if (mode === 'posts') {
    return [...new Set(entries
      .filter(e => new URL(e.loc).pathname.startsWith('/blog/') && e.lastmod && (!since || e.lastmod.slice(0, 10) >= since))
      .map(e => e.loc))];
  }
  throw new Error(`Unknown IndexNow mode: ${mode}`);
}

export function payloads(urls, key = INDEXNOW_KEY) {
  const out = [];
  for (let i = 0; i < urls.length; i += BATCH) {
    out.push({ host: HOST, key, keyLocation: `https://${HOST}/${key}.txt`, urlList: urls.slice(i, i + BATCH) });
  }
  return out;
}

// 200 and 202 are accepted. Anything else is reported, never thrown, so a
// search engine hiccup cannot fail a publication.
export async function submit(urls, { fetchImpl = fetch, key = INDEXNOW_KEY } = {}) {
  const results = [];
  for (const body of payloads(urls, key)) {
    try {
      const res = await fetchImpl(INDEXNOW_ENDPOINT, {
        method: 'POST',
        headers: { 'content-type': 'application/json; charset=utf-8' },
        body: JSON.stringify(body),
      });
      results.push({ count: body.urlList.length, status: res.status, ok: res.status === 200 || res.status === 202 });
    } catch (error) {
      results.push({ count: body.urlList.length, status: null, ok: false, error: String(error?.message || error) });
    }
  }
  return results;
}
