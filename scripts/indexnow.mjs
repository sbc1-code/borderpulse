// Usage: node scripts/indexnow.mjs [--mode all|posts] [--since YYYY-MM-DD] [--dry-run]
// Reads the sitemap the build just wrote and pings IndexNow. Always exits 0.
import fs from 'node:fs';
import { pickUrls, sitemapEntries, submit } from './lib/indexnow.mjs';

const args = process.argv.slice(2);
const opt = name => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : null; };
const mode = opt('mode') || 'all';
const since = opt('since') || new Date(Date.now() - 2 * 86400000).toISOString().slice(0, 10);
const dryRun = args.includes('--dry-run');

const xml = fs.readFileSync(new URL('../public/sitemap.xml', import.meta.url), 'utf8');
const urls = pickUrls(sitemapEntries(xml), mode, since);
console.log(`IndexNow ${mode}: ${urls.length} URL(s)${mode === 'posts' ? ` since ${since}` : ''}`);
if (dryRun || urls.length === 0) {
  urls.slice(0, 20).forEach(u => console.log(`  ${u}`));
} else {
  for (const r of await submit(urls)) {
    console.log(`  ${r.count} URL(s): ${r.ok ? 'accepted' : 'not accepted'} (${r.status ?? r.error})`);
  }
}
