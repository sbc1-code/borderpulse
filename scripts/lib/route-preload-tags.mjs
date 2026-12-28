// Adds <link rel="modulepreload"> for a prerendered page's own route chunk
// (and the chunks it imports statically), so the browser fetches them in
// parallel with the entry instead of discovering them after the entry runs.
import fs from 'node:fs';
import path from 'node:path';
import { readChunks, staticClosure, chunkFor, entryChunks } from './route-chunks.mjs';

// Path of a prerendered page -> the lazy route module(s) App.jsx renders there.
export function routeModulesFor(pathname) {
  const p = pathname.replace(/\/?$/, '/');
  if (p === '/' || p === '/es/') return ['Dashboard'];
  let m;
  if (/^\/(crossing|cruce)\/[^/]+\/$/.test(p)) return ['CrossingDetail'];
  if (p === '/blog/') return ['Blog'];
  if ((m = p.match(/^\/blog\/([^/]+)\/$/))) return ['BlogPost', m[1]];
  if (/^\/(city|ciudad)\/[^/]+\/$/.test(p)) return ['CityGuide'];
  if (p === '/cities/' || p === '/ciudades/') return ['Cities'];
  if (/^\/best-time\//.test(p)) return ['BestTime'];
  if (/^\/compare\/[^/]+\/$/.test(p)) return ['Compare'];
  if (/^\/walk-or-drive\/[^/]+\/$/.test(p)) return ['WalkOrDrive'];
  if (/^\/lane-flip\//.test(p)) return ['LaneFlip'];
  if (/^\/embed\/city\/[^/]+\/$/.test(p)) return ['EmbedCity'];
  if (/^\/embed\/[^/]+\/$/.test(p)) return ['Embed'];
  if (p === '/atlas/' || p === '/es/atlas/') return ['Atlas'];
  if (p === '/widget/' || p === '/es/widget/') return ['WidgetGuide'];
  if (p === '/about/') return ['About'];
  if (p === '/methodology/' || p === '/metodologia/') return ['Methodology'];
  if (p === '/privacy/' || p === '/privacidad/') return ['Privacy'];
  if (/^\/(terms|terminos|disclosures|avisos|accessibility|accesibilidad)\/$/.test(p)) return ['Legal'];
  if (p === '/feature-your-business/' || p === '/anunciate/') return ['FeatureBusiness'];
  return [];
}

function listIndexFiles(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...listIndexFiles(full));
    else if (entry.name === 'index.html') out.push(full);
  }
  return out;
}

export function addRoutePreloads(distDir) {
  const chunks = readChunks(distDir);
  const shell = fs.readFileSync(path.join(distDir, 'index.html'), 'utf8');
  const { entry, preloads } = entryChunks(distDir, shell);
  if (!entry) return 0;
  const base = new Set(staticClosure(chunks, [entry, ...preloads]));
  const tagsFor = new Map();
  let written = 0;
  for (const file of listIndexFiles(distDir)) {
    const relative = path.relative(distDir, file).split(path.sep).join('/');
    const pathname = relative === 'index.html' ? '/' : `/${relative.replace(/index\.html$/, '')}`;
    const modules = routeModulesFor(pathname);
    if (!modules.length) continue;
    let html = fs.readFileSync(file, 'utf8');
    // Redirect stubs and standalone documents do not load the app.
    if (!html.includes(`/assets/${entry}`) || /http-equiv=["']refresh["']/i.test(html)) continue;
    const key = modules.join('|');
    if (!tagsFor.has(key)) {
      const roots = modules.map((name) => chunkFor(chunks, name)).filter(Boolean);
      const extra = staticClosure(chunks, roots).filter((chunk) => !base.has(chunk));
      tagsFor.set(key, extra.map((chunk) => `<link rel="modulepreload" crossorigin data-route-preload href="/assets/${chunk}">`).join('\n    '));
    }
    const tags = tagsFor.get(key);
    if (!tags || html.includes('data-route-preload')) continue;
    html = html.replace(/<\/head>/i, `    ${tags}\n  </head>`);
    fs.writeFileSync(file, html);
    written += 1;
  }
  return written;
}
