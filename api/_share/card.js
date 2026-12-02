// The live-wait preview for a shared crossing link: the page a link-preview
// bot reads and the 1200x630 image it shows. Pure string builders, so the
// tests can check them without a renderer. api/share.js serves both.
import { LOCAL_LANES, laneLabel, normalizeLane } from '../../src/lib/laneContext.js';
import { availableLaneWait } from '../../src/lib/crossingAvailability.js';
import { crossingDisplayName } from '../../src/lib/crossingNames.js';

export const CARD_W = 1200;
export const CARD_H = 630;
const BG = '#0b0b0b';
const FG = '#f2f2f2';
const MUTED = '#9a9a9a';
const ACCENT = '#8fb08a';
const FONT = 'Inter';

export function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function wrap(text, maxChars, maxLines) {
  const words = String(text).split(/\s+/).filter(Boolean);
  const lines = [];
  let cur = '';
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w;
    if (next.length > maxChars && cur) { lines.push(cur); cur = w; } else cur = next;
  }
  if (cur) lines.push(cur);
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines);
    kept[maxLines - 1] = `${kept[maxLines - 1].replace(/[.,]$/, '')}…`;
    return kept;
  }
  return lines;
}

// CBP writes the report time as "At 5:00 pm MST"; keep the clock and zone.
export function reportClock(lane) {
  const raw = typeof lane?.update_time === 'string' ? lane.update_time.trim() : '';
  return raw.replace(/^at\s+/i, '');
}

// Everything the page and the image say, in one place.
export function shareSummary(crossing, lane, language = 'en') {
  const es = language === 'es';
  const key = normalizeLane(lane);
  const name = crossingDisplayName(crossing, language) || crossing?.name || 'BorderPulse';
  const wait = availableLaneWait(crossing, key);
  const laneName = laneLabel(key, language);
  const others = LOCAL_LANES
    .filter((item) => item.key !== key)
    .map((item) => ({ label: es ? item.es : item.en, wait: availableLaneWait(crossing, item.key) }))
    .filter((item) => item.wait != null);
  const clock = wait != null ? reportClock(crossing?.lanes?.[key]) : '';
  const title = wait != null
    ? `${name}: ${wait} min ${es ? 'de espera' : 'wait'} (${laneName})`
    : `${name}: ${es ? 'tiempos de espera' : 'border wait times'}`;
  const otherText = others.map((o) => `${o.label} ${o.wait} min`).join(' · ');
  const parts = [];
  if (otherText) parts.push(otherText);
  if (clock) parts.push(`${es ? 'Reporte CBP' : 'CBP report'}: ${clock}`);
  parts.push(es ? 'Consulta la espera actual en BorderPulse.' : 'Check the current wait on BorderPulse.');
  return { name, wait, laneName, others, clock, title, description: parts.join('. ').replace(/\.\./g, '.') };
}

export function cardSvg(summary, language = 'en') {
  const es = language === 'es';
  const { name, wait, laneName, others, clock } = summary;
  const nameLines = wrap(name, 30, 2);
  const nameY = 200;
  const nameStep = 66;
  const bigY = nameY + nameLines.length * nameStep + 150;
  const kicker = es ? 'ESPERA REPORTADA POR CBP' : 'CBP-REPORTED WAIT';
  const nameTspans = nameLines
    .map((line, i) => `<tspan x="80" y="${nameY + i * nameStep}">${esc(line)}</tspan>`).join('');
  const big = wait != null
    ? `<text x="80" y="${bigY}" font-size="170" font-weight="700" fill="${FG}" letter-spacing="-4">${esc(wait)}<tspan font-size="64" fill="${ACCENT}" dx="18" letter-spacing="0">min</tspan></text>
    <text x="80" y="${bigY + 54}" font-size="34" font-weight="700" fill="${ACCENT}">${esc(laneName)}</text>`
    : `<text x="80" y="${bigY - 40}" font-size="54" font-weight="700" fill="${FG}">${esc(es ? 'Sin reporte actual para este carril' : 'No current report for this lane')}</text>`;
  const otherLine = others.slice(0, 3).map((o) => `${o.label} ${o.wait}`).join('  ·  ');
  const footer = [clock && `${es ? 'Reporte CBP' : 'CBP report'} ${clock}`, 'borderpulse.com'].filter(Boolean).join('  ·  ');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${CARD_W}" height="${CARD_H}" viewBox="0 0 ${CARD_W} ${CARD_H}">
  <rect width="${CARD_W}" height="${CARD_H}" fill="${BG}"/>
  <rect x="0" y="0" width="12" height="${CARD_H}" fill="${ACCENT}"/>
  <g font-family="${FONT}">
    <text x="80" y="92" font-size="30" font-weight="700" fill="${FG}">BorderPulse</text>
    <text x="80" y="134" font-size="22" font-weight="700" fill="${ACCENT}" letter-spacing="2">${esc(kicker)}</text>
    <text font-size="56" font-weight="700" fill="${FG}">${nameTspans}</text>
    ${big}
    ${otherLine ? `<text x="${CARD_W - 80}" y="${bigY + 54}" text-anchor="end" font-size="28" font-weight="400" fill="${MUTED}">${esc(`${otherLine} (min)`)}</text>` : ''}
    <text x="80" y="${CARD_H - 48}" font-size="26" font-weight="400" fill="${MUTED}">${esc(footer)}</text>
  </g>
</svg>`;
}

// The page link-preview bots read. People never see it: they are redirected
// before it is built, and the script below covers any that slip through.
export function previewHtml({ summary, language = 'en', shareUrl, imageUrl, destination, canonical }) {
  const es = language === 'es';
  const t = esc(summary.title);
  const d = esc(summary.description);
  return `<!doctype html>
<html lang="${es ? 'es' : 'en'}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${t} | BorderPulse</title>
<meta name="description" content="${d}">
<link rel="canonical" href="${esc(canonical)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="BorderPulse">
<meta property="og:locale" content="${es ? 'es_MX' : 'en_US'}">
<meta property="og:title" content="${t}">
<meta property="og:description" content="${d}">
<meta property="og:url" content="${esc(shareUrl)}">
<meta property="og:image" content="${esc(imageUrl)}">
<meta property="og:image:width" content="${CARD_W}">
<meta property="og:image:height" content="${CARD_H}">
<meta property="og:image:type" content="image/png">
<meta property="og:image:alt" content="${t}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${t}">
<meta name="twitter:description" content="${d}">
<meta name="twitter:image" content="${esc(imageUrl)}">
</head>
<body>
<p><a href="${esc(destination)}">${t}</a></p>
<script>location.replace(${JSON.stringify(destination).replace(/</g, '\\u003c')});</script>
</body>
</html>`;
}
