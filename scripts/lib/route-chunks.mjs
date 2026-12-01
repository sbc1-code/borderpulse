// What a browser must download before a route can render: the entry, the
// chunks the entry imports statically, and the route's own chunk with its
// static imports. Dynamic import() targets are left out on purpose: they load
// on demand. Used by the bundle budget and by prerender's modulepreload tags.
import fs from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';

const STATIC_IMPORT = /(?:import|export)\s*(?:[^"'()]*?from\s*)?["']\.\/([^"']+\.js)["']/g;

export function readChunks(distDir) {
  const assetsDir = path.join(distDir, 'assets');
  // A dist without built assets (a test fixture, a prerender-only run) has no chunks.
  const files = fs.existsSync(assetsDir) ? fs.readdirSync(assetsDir).filter((file) => file.endsWith('.js')) : [];
  const known = new Set(files);
  const imports = new Map();
  const gzipBytes = new Map();
  for (const file of files) {
    const source = fs.readFileSync(path.join(assetsDir, file));
    gzipBytes.set(file, gzipSync(source).length);
    const found = new Set();
    for (const match of source.toString('utf8').matchAll(STATIC_IMPORT)) {
      if (known.has(match[1])) found.add(match[1]);
    }
    imports.set(file, [...found]);
  }
  return { files, imports, gzipBytes };
}

export function staticClosure(chunks, roots) {
  const seen = new Set();
  const walk = (file) => {
    if (seen.has(file) || !chunks.imports.has(file)) return;
    seen.add(file);
    chunks.imports.get(file).forEach(walk);
  };
  roots.forEach(walk);
  return [...seen];
}

// Vite names a lazy route chunk after its module: Dashboard-<hash>.js.
export function chunkFor(chunks, name) {
  const pattern = new RegExp(`^${name}-[\\w-]{8}\\.js$`);
  return chunks.files.find((file) => pattern.test(file)) || null;
}

export function entryChunks(distDir, indexHtml = fs.readFileSync(path.join(distDir, 'index.html'), 'utf8')) {
  const entry = indexHtml.match(/<script[^>]+src="\/assets\/(index-[^"]+\.js)"/)?.[1] || null;
  // Vite's own preloads only; the per-route ones prerender adds are marked.
  const preloads = [...indexHtml.matchAll(/<link[^>]+rel="modulepreload"[^>]+href="\/assets\/([^"]+\.js)"[^>]*>/g)]
    .filter((m) => !m[0].includes('data-route-preload'))
    .map((m) => m[1]);
  return { entry, preloads };
}

export function closureGzipKb(chunks, files) {
  return files.reduce((sum, file) => sum + (chunks.gzipBytes.get(file) || 0), 0) / 1024;
}

// Chunks the named route needs beyond what index.html already loads.
export function routePreloads(distDir, name, indexHtml) {
  const chunks = readChunks(distDir);
  const { entry, preloads } = entryChunks(distDir, indexHtml);
  const route = chunkFor(chunks, name);
  if (!entry || !route) return [];
  const base = new Set(staticClosure(chunks, [entry, ...preloads]));
  return staticClosure(chunks, [route]).filter((file) => !base.has(file));
}
