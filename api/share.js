import fs from 'node:fs';
import { normalizeLane, DEFAULT_LANE } from '../src/lib/laneContext.js';
import { crossingForSlug } from '../src/lib/slugs.js';
import {
  SHARE_ORIGIN, cleanBucket, cleanChannel, cleanSlug, isPreviewBot, shareBucket, shareDestination,
} from '../src/lib/shareLink.js';
import { cardSvg, previewHtml, shareSummary, CARD_W } from './_share/card.js';

// Shared wait links: /s/<slug>/<v> and /s/<slug>/<v>/card.png (vercel.json).
//
// A person opening the link gets a 302 to the crossing page with UTM tags,
// without any data fetch. A link-preview bot gets a page whose title and
// image carry the CBP-reported wait at fetch time. The image is cached at
// the CDN per URL, and <v> changes every 15 minutes, so a link shared later
// shows a newer number. Any failure on the image falls back to the crossing's
// static card from the daily build, so a preview never comes up blank.
export const config = { maxDuration: 10 };

const FONT_FILES = [
  new URL('./_share/Inter-Regular.otf', import.meta.url),
  new URL('./_share/Inter-Bold.otf', import.meta.url),
];

function query(req) {
  const q = { ...(req.query || {}) };
  try {
    const url = new URL(req.url || '/', SHARE_ORIGIN);
    for (const [k, v] of url.searchParams) if (q[k] == null) q[k] = v;
  } catch { /* keep req.query */ }
  return q;
}

function hostBase(req) {
  const host = req.headers?.host;
  const allowed = ['borderpulse.com', 'www.borderpulse.com', process.env.VERCEL_URL, process.env.VERCEL_PROJECT_PRODUCTION_URL].filter(Boolean);
  return allowed.includes(host) ? `https://${host}` : SHARE_ORIGIN;
}

// The site's own CDN-cached CBP endpoint first, the bundled snapshot second.
async function loadCrossings(base, deadline) {
  for (const path of ['/api/public/crossings', '/data/crossings.json']) {
    const left = deadline - Date.now();
    if (left < 300) break;
    try {
      const res = await fetch(`${base}${path}`, { signal: AbortSignal.timeout(Math.min(4_000, left)) });
      if (!res.ok) continue;
      const data = await res.json();
      if (Array.isArray(data?.crossings) && data.crossings.length) return data.crossings;
    } catch (error) {
      console.error('[share] data', path, error?.message || error);
    }
  }
  return null;
}

function redirect(res, location, cache) {
  res.status(302);
  res.setHeader('Location', location);
  res.setHeader('Cache-Control', 'no-store');
  if (cache) {
    res.setHeader('Vercel-CDN-Cache-Control', cache);
    res.setHeader('CDN-Cache-Control', cache);
  }
  res.end();
}

async function renderPng(svg) {
  const { Resvg } = await import('@resvg/resvg-js');
  const resvg = new Resvg(svg, {
    fitTo: { mode: 'width', value: CARD_W },
    font: {
      fontFiles: FONT_FILES.map((u) => u.pathname),
      loadSystemFonts: false,
      defaultFontFamily: 'Inter',
    },
  });
  return resvg.render().asPng();
}

export default async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.status(405).end('Method not allowed');
    return;
  }
  const q = query(req);
  const slug = cleanSlug(q.slug);
  const lane = normalizeLane(q.lane);
  const language = q.lang === 'es' ? 'es' : 'en';
  const channel = cleanChannel(q.src);
  const card = q.card === '1';
  const destination = shareDestination({ slug, lane, language, channel });

  if (!slug) return redirect(res, `${SHARE_ORIGIN}/`);
  if (!card && !isPreviewBot(req.headers?.['user-agent'])) {
    res.setHeader('Vary', 'User-Agent');
    return redirect(res, destination);
  }

  const base = hostBase(req);
  const staticCard = `${SHARE_ORIGIN}/og/${language === 'es' ? 'cruce/' : ''}${slug}.png`;
  const deadline = Date.now() + 8_000;
  const crossings = await loadCrossings(base, deadline);
  const crossing = crossings ? crossingForSlug(slug, crossings) : null;

  if (card) {
    if (!crossing) return redirect(res, staticCard, 'public, s-maxage=60');
    try {
      const png = await renderPng(cardSvg(shareSummary(crossing, lane, language), language));
      res.status(200);
      res.setHeader('Content-Type', 'image/png');
      res.setHeader('Cache-Control', 'public, max-age=900');
      res.setHeader('Vercel-CDN-Cache-Control', 'public, s-maxage=900, stale-while-revalidate=900');
      res.setHeader('CDN-Cache-Control', 'public, s-maxage=900, stale-while-revalidate=900');
      res.end(png);
    } catch (error) {
      console.error('[share] card', error?.message || error);
      redirect(res, staticCard, 'public, s-maxage=60');
    }
    return;
  }

  if (!crossing) return redirect(res, destination);
  const v = cleanBucket(q.v) || shareBucket();
  const params = new URLSearchParams();
  if (lane !== DEFAULT_LANE) params.set('lane', lane);
  if (language === 'es') params.set('lang', 'es');
  const suffix = params.toString() ? `?${params}` : '';
  const shareParams = new URLSearchParams(params);
  shareParams.set('src', channel);
  const html = previewHtml({
    summary: shareSummary(crossing, lane, language),
    language,
    shareUrl: `${SHARE_ORIGIN}/s/${slug}/${v}?${shareParams}`,
    imageUrl: `${SHARE_ORIGIN}/s/${slug}/${v}/card.png${suffix}`,
    destination,
    canonical: `${SHARE_ORIGIN}/${language === 'es' ? 'cruce' : 'crossing'}/${slug}/`,
  });
  res.status(200);
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Vary', 'User-Agent');
  res.setHeader('X-Robots-Tag', 'noindex');
  res.end(req.method === 'HEAD' ? '' : html);
}

// Exported for tests: the font files must ship with the function.
export const fontFilesExist = () => FONT_FILES.every((u) => fs.existsSync(u));
