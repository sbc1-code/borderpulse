// One-time Claude API page build (Dec 2026). See docs/MEGA-BUILD.md.
//
// The model writes prose only. Everything a reader could act on is fixed by
// script: figures come from a fact sheet computed from the committed CBP
// aggregates, and a validator rejects any number the sheet does not hold, any
// link off the allowlist, and any markup beyond plain markdown. The sheet is
// published next to the article so every figure can be checked.

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import matter from 'gray-matter';
import { isSparseCell, cellSamples } from '../../src/lib/aggregates.js';
import { isHourWithinOperatingHours } from '../../src/components/utils/crossingMeta.js';
import { buildSlugMap } from '../../src/lib/slugs.js';

export const SOURCE = 'mega-build';
export const AUTHOR = 'borderpulse-editorial-ai';
export const RECEIPT_DIR = 'public/data/mega-build';
export const MIN_CROSSING_SAMPLES = 500;
export const MIN_PUBLISHED_CELLS = 42; // about 6 publishable hours a day

const DAYS = {
  en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  es: ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'],
};
const MONTHS = {
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  es: ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'],
};

export function hourLabel(h, lang) {
  const n = h % 12 || 12;
  if (lang === 'es') return `${n} ${h >= 12 ? 'p. m.' : 'a. m.'}`;
  return `${n} ${h >= 12 ? 'PM' : 'AM'}`;
}

export function dateLabel(iso, lang) {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  return lang === 'es' ? `${d} de ${MONTHS.es[m - 1]} de ${y}` : `${MONTHS.en[m - 1]} ${d}, ${y}`;
}

function median(values) {
  const v = [...values].sort((a, b) => a - b);
  if (!v.length) return null;
  const mid = Math.floor(v.length / 2);
  return Math.round(v.length % 2 ? v[mid] : (v[mid - 1] + v[mid]) / 2);
}

export function loadManifest(root) {
  return JSON.parse(fs.readFileSync(path.join(root, 'scripts/mega-build/manifest.json'), 'utf8'));
}

function readAggregate(root, slug) {
  const file = path.join(root, 'public/data/aggregates', `${slug}.json`);
  if (!fs.existsSync(file)) return null;
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

// Summary of one crossing's 7 x 24 grid. Only cells that clear the site's
// publishing floor and fall inside the port's published hours are used, the
// same rules the site's own "best hour" follows, so a closed port can never
// read as a short wait.
export function crossingFacts(slug, agg, crossing) {
  const cells = (agg.by_hour || []).filter((c) => !isSparseCell(c) && isHourWithinOperatingHours(crossing, c.day, c.hour));
  if ((agg.sample_count || 0) < MIN_CROSSING_SAMPLES || cells.length < MIN_PUBLISHED_CELLS) return null;
  const cell = (c) => ({
    day_en: DAYS.en[c.day], day_es: DAYS.es[c.day],
    hour_en: hourLabel(c.hour, 'en'), hour_es: hourLabel(c.hour, 'es'),
    median_minutes: c.median, samples: cellSamples(c),
  });
  const byHour = [];
  for (let h = 0; h < 24; h++) {
    const vals = cells.filter((c) => c.hour === h).map((c) => c.median);
    if (vals.length >= 3) byHour.push({ hour: h, median: median(vals) });
  }
  const hourRow = (r) => ({ hour_en: hourLabel(r.hour, 'en'), hour_es: hourLabel(r.hour, 'es'), median_minutes: r.median });
  const asc = [...byHour].sort((a, b) => a.median - b.median || a.hour - b.hour);
  const desc = [...byHour].sort((a, b) => b.median - a.median || a.hour - b.hour);
  const byDay = DAYS.en.map((_, d) => {
    const vals = cells.filter((c) => c.day === d).map((c) => c.median);
    return vals.length >= 6 ? { day_en: DAYS.en[d], day_es: DAYS.es[d], median_minutes: median(vals) } : null;
  }).filter(Boolean);
  const bySample = (a, b) => cellSamples(b) - cellSamples(a) || a.day - b.day || a.hour - b.hour;
  return {
    slug,
    name: agg.name,
    live_page_en: `/crossing/${slug}/`,
    live_page_es: `/cruce/${slug}/`,
    best_time_page: `/best-time/${slug}/`,
    lookback_days: agg.lookback_days,
    data_through_en: dateLabel(agg.generated_at, 'en'),
    data_through_es: dateLabel(agg.generated_at, 'es'),
    total_samples: agg.sample_count,
    overall_median_minutes: agg.overall_median,
    lightest_hours_all_week: asc.slice(0, 3).map(hourRow),
    heaviest_hours_all_week: desc.slice(0, 3).map(hourRow),
    median_by_day: byDay,
    lightest_day_hour_cells: [...cells].sort((a, b) => a.median - b.median || bySample(a, b)).slice(0, 5).map(cell),
    heaviest_day_hour_cells: [...cells].sort((a, b) => b.median - a.median || bySample(a, b)).slice(0, 5).map(cell),
  };
}

export function loadCrossingsBySlug(root) {
  const doc = JSON.parse(fs.readFileSync(path.join(root, 'public/data/crossings.json'), 'utf8'));
  const list = doc.crossings || [];
  const { portToSlug } = buildSlugMap(list);
  return new Map(list.map((c) => [portToSlug[c.port_number], c]));
}

export function buildFactSheet(root, topic, crossingsBySlug = loadCrossingsBySlug(root)) {
  const crossings = [];
  const dropped = [];
  for (const slug of topic.crossings) {
    const agg = readAggregate(root, slug);
    const meta = crossingsBySlug.get(slug);
    const facts = agg && meta && crossingFacts(slug, agg, meta);
    if (facts) crossings.push(facts); else dropped.push(slug);
  }
  return {
    topic: topic.key,
    place_en: topic.placeEn,
    place_es: topic.placeEs,
    us_side: topic.usSide,
    mexico_side: topic.mxSide,
    direction: 'northbound into the United States, passenger vehicles, standard lanes',
    hours_note: 'Hours are local time at the port. Medians are per day of week and hour of day.',
    crossings,
    left_out_for_too_little_data: dropped,
  };
}

export function sheetHash(sheet) {
  return crypto.createHash('sha256').update(JSON.stringify(sheet)).digest('hex');
}

// Every number the model may write: all numbers in the sheet, including those
// inside labels and dates, plus 0 to 12 for hours, list counts and days, and 24.
export function allowedNumbers(sheet) {
  const set = new Set([...Array.from({ length: 13 }, (_, i) => String(i)), '24']);
  const walk = (v) => {
    if (typeof v === 'number') set.add(String(v));
    else if (typeof v === 'string') for (const m of v.match(/\d+/g) || []) set.add(String(Number(m)));
    else if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === 'object') Object.values(v).forEach(walk);
  };
  walk(sheet);
  return set;
}

export function allowedLinks(sheet, lang) {
  const set = new Set();
  for (const c of sheet.crossings) {
    set.add(lang === 'es' ? c.live_page_es : c.live_page_en);
    set.add(c.best_time_page);
  }
  return set;
}

const BANNED = [
  [/[–—]/, 'em or en dash'],
  [/\b(un)?safe(ly|r|st)?\b/i, 'the word "safe"'],
  [/\b(in)?segur[oa]s?\b/i, 'the word "seguro"'],
  [/[{}]/, 'curly brace'],
  [/<\/?[A-Za-z!]/, 'HTML or JSX tag'],
  [/^\s*(import|export)\s/m, 'import or export line'],
  [/^#\s/m, 'top-level heading'],
  [/!\[/, 'image'],
  [/^\s*\|.*\|\s*$/m, 'table'],
  [/https?:\/\//i, 'written-out URL'],
];

// Returns a list of problems with one piece of model text; empty when clean.
export function checkText(text, { numbers, links, field }) {
  const problems = [];
  for (const [re, what] of BANNED) if (re.test(text)) problems.push(`${field}: contains ${what}`);
  const linkRe = /\]\(([^)\s]*)\)/g;
  let m;
  while ((m = linkRe.exec(text))) {
    if (!links.has(m[1])) problems.push(`${field}: link "${m[1]}" is not allowed`);
  }
  const prose = text.replace(/\]\([^)]*\)/g, ']').replace(/^\s*\d+\.\s/gm, '');
  for (const n of prose.match(/\d[\d,]*(?:\.\d+)?/g) || []) {
    const norm = n.replace(/,/g, '');
    if (!numbers.has(norm)) problems.push(`${field}: number ${n} is not in the fact sheet`);
  }
  return problems;
}

export function checkVersion(v, lang, sheet) {
  const numbers = allowedNumbers(sheet);
  const links = allowedLinks(sheet, lang);
  const problems = [];
  if (!v || typeof v !== 'object') return [`${lang}: missing`];
  const start = lang === 'es' ? 'Mejor hora para cruzar' : 'Best time to cross';
  if (typeof v.title !== 'string' || !v.title.startsWith(start) || v.title.length > 75) problems.push(`${lang}.title: must start with "${start}" and stay under 75 characters`);
  if (typeof v.description !== 'string' || v.description.length < 80 || v.description.length > 180) problems.push(`${lang}.description: must be 80 to 180 characters`);
  if (!Array.isArray(v.tags) || v.tags.some((t) => typeof t !== 'string' || !/^[a-z0-9-]+$/.test(t))) problems.push(`${lang}.tags: lowercase words only`);
  if (typeof v.lead !== 'string' || !/\d/.test(v.lead)) problems.push(`${lang}.lead: must answer with figures`);
  const words = typeof v.body === 'string' ? v.body.split(/\s+/).filter(Boolean).length : 0;
  if (words < 300 || words > 1100) problems.push(`${lang}.body: ${words} words, want 300 to 1100`);
  if (typeof v.body === 'string' && (v.body.match(/^## /gm) || []).length < 2) problems.push(`${lang}.body: needs at least two "## " sections`);
  for (const field of ['title', 'description', 'lead', 'body']) {
    if (typeof v[field] === 'string') problems.push(...checkText(v[field], { numbers, links, field: `${lang}.${field}` }));
  }
  return problems;
}

const LABELS = {
  en: {
    notice: (d) => `> **Historical analysis.** Fixed figures describe this article's dated sample, computed from data through ${d}. Charts use separately published history. Check their source dates and the latest lane reports before traveling.`,
    chart: (c) => `${c.name}: median northbound wait, last ${c.lookback_days} days`,
    sources: 'Sources and method',
    method: (cs) => `Border Pulse stores snapshots of [CBP's public wait times](https://bwt.cbp.gov/). The figures above are medians per day of week and hour of day over the last ${cs[0].lookback_days} days of data, through ${cs[0].data_through_en}, from ${cs.map((c) => `${c.total_samples} samples at ${c.name}`).join(', ')}. Day and hour cells with fewer than 5 samples are left out. Medians move as new snapshots arrive, so check the live page before you leave.`,
    disclosure: (key) => `This article was written by AI from the [fact sheet published with it](/data/mega-build/${key}.json). A script checks every figure against that sheet before publication. No individual human review.`,
    advisory: (s) => `The State Department publishes a travel advisory for Mexico with state-level guidance. Read the current text for ${s}, and any U.S. embassy alerts, before you cross.`,
  },
  es: {
    notice: (d) => `> **Análisis histórico.** Las cifras fijas describen la muestra fechada de este artículo, calculada con datos hasta el ${d}. Las gráficas usan un historial publicado aparte. Revisa sus fechas de origen y los reportes más recientes de cada carril antes de viajar.`,
    chart: (c) => `${c.name}: espera mediana hacia EE. UU., últimos ${c.lookback_days} días`,
    sources: 'Fuentes y método',
    method: (cs) => `Border Pulse guarda capturas de los [tiempos de espera públicos de CBP](https://bwt.cbp.gov/). Las cifras de arriba son medianas por día de la semana y hora del día en los últimos ${cs[0].lookback_days} días de datos, hasta el ${cs[0].data_through_es}, con ${cs.map((c) => `${c.total_samples} muestras en ${c.name}`).join(', ')}. Se omiten las celdas de día y hora con menos de 5 muestras. Las medianas cambian conforme llegan capturas nuevas, así que revisa la página en vivo antes de salir.`,
    disclosure: (key) => `Este artículo fue escrito por IA a partir de la [hoja de datos publicada con él](/data/mega-build/${key}.json). Un script compara cada cifra con esa hoja antes de publicar. Sin revisión humana individual.`,
    advisory: (s) => `El Departamento de Estado de EE. UU. publica un aviso de viaje para México con orientación por estado. Lee el texto vigente para ${s}, y cualquier alerta de la embajada de EE. UU., antes de cruzar.`,
  },
};

// Builds the MDX for one language. The model's text fills lead and body; the
// notice, charts, sources, disclosure and advisory are fixed here.
export function assemblePost({ topic, sheet, version, lang, date }) {
  const L = LABELS[lang];
  const slug = lang === 'es' ? topic.slugEs : topic.slugEn;
  const tags = [...new Set([...topic.tags, ...(version.tags || [])])].slice(0, 6);
  const fm = {
    title: version.title.trim(),
    description: version.description.trim(),
    slug,
    date,
    author: AUTHOR,
    pillar: 'data-analysis',
    lang,
    tags,
    translationKey: `mega-${topic.key}`,
    topicKey: `mega-${topic.key}`,
    hero: `/og/blog/${slug}.png`,
    relatedCrossings: sheet.crossings.map((c) => c.slug),
    officialSources: [
      { label: lang === 'es' ? 'Tiempos de espera de CBP' : 'CBP Border Wait Times', url: 'https://bwt.cbp.gov/' },
      { label: lang === 'es' ? 'Aviso de viaje para México (Departamento de Estado)' : 'Mexico travel advisory (U.S. Department of State)', url: 'https://travel.state.gov/en/international-travel/travel-advisories/mexico.html' },
    ],
    draft: false,
    source: SOURCE,
    humanEdited: false,
  };
  const charts = sheet.crossings.map((c) => `<BestTimeChart slug="${c.slug}" title="${L.chart(c).replace(/"/g, '')}" />`).join('\n\n');
  const body = [
    L.notice(lang === 'es' ? sheet.crossings[0].data_through_es : sheet.crossings[0].data_through_en),
    version.lead.trim(),
    charts,
    version.body.trim(),
    `## ${L.sources}`,
    L.method(sheet.crossings),
    L.disclosure(topic.key),
    `<OfficialSource agency="${lang === 'es' ? 'Departamento de Estado de EE. UU.' : 'U.S. Department of State'}" url="https://travel.state.gov/en/international-travel/travel-advisories/mexico.html">\n  ${L.advisory(topic.mxState)}\n</OfficialSource>`,
  ].join('\n\n');
  return { slug, mdx: matter.stringify(`\n${body}\n`, fm) };
}

// Build-time guard: a mega-build post must still match its published fact
// sheet. A hand edit that adds an unchecked figure fails the build; to edit
// freely, set source to "human" and humanEdited to true.
export function validateMegaBuildPosts(root) {
  const blogDir = path.join(root, 'src/content/blog');
  const errors = [];
  const byKey = new Map();
  for (const file of fs.readdirSync(blogDir).filter((f) => f.endsWith('.mdx'))) {
    const { data, content } = matter(fs.readFileSync(path.join(blogDir, file), 'utf8'));
    if (data.source !== SOURCE) continue;
    const key = String(data.topicKey || '').replace(/^mega-/, '');
    const receiptPath = path.join(root, RECEIPT_DIR, `${key}.json`);
    if (!key || !fs.existsSync(receiptPath)) { errors.push(`[${file}] missing fact sheet ${RECEIPT_DIR}/${key}.json`); continue; }
    const receipt = JSON.parse(fs.readFileSync(receiptPath, 'utf8'));
    if (sheetHash(receipt.factSheet) !== receipt.factSheetSha256) errors.push(`[${file}] fact sheet hash does not match`);
    if (data.humanEdited !== false || data.author !== AUTHOR) errors.push(`[${file}] must keep humanEdited: false and author ${AUTHOR}`);
    if (!content.includes(`/data/mega-build/${key}.json`)) errors.push(`[${file}] must keep the AI disclosure line`);
    const lang = data.lang;
    const sheet = receipt.factSheet;
    const numbers = allowedNumbers(sheet);
    const links = allowedLinks(sheet, lang);
    links.add(`/data/mega-build/${key}.json`);
    links.add('https://bwt.cbp.gov/');
    // Only check the model-written part: from the first line after the notice
    // to the fixed sources heading, with chart components removed.
    const sourcesHeading = lang === 'es' ? '## Fuentes y método' : '## Sources and method';
    const written = content.split(sourcesHeading)[0]
      .replace(/^>.*$/m, '')
      .replace(/<BestTimeChart[^>]*\/>/g, '');
    const fmText = `${data.title}\n${data.description}`;
    for (const p of checkText(written + '\n' + fmText, { numbers, links, field: file })) errors.push(p);
    const list = byKey.get(key) || [];
    list.push(lang);
    byKey.set(key, list);
  }
  for (const [key, langs] of byKey) {
    if (!(langs.includes('en') && langs.includes('es'))) errors.push(`[mega-${key}] needs both an English and a Spanish post`);
  }
  if (errors.length) {
    throw new Error(`mega-build validation failed:\n  ${errors.join('\n  ')}`);
  }
  return byKey.size;
}
