// Shared rules for the free wait-time widget: where each widget lives, where its
// "by Border Pulse" link points, and the copy-paste code a site owner gets.
//
// The snippet is an iframe plus one plain HTML link under it. A link inside the
// iframe counts for borderpulse.com itself, not for the page that embeds it, so
// the visible attribution link is what credits the source on the host page.

export const EMBED_ORIGIN = 'https://borderpulse.com';

export const WIDGET_GUIDE_PATH = { en: '/widget/', es: '/es/widget/' };

// Shared by the guide page and its prerendered head.
export const WIDGET_META = {
  en: {
    title: 'Free border wait time widget for your website | Border Pulse',
    desc: 'Add official CBP border wait times to your site. Copy and paste one crossing or a whole border city, in English or Spanish. Free, no ads, no sign-up.',
    h1: 'Free border wait time widget',
  },
  es: {
    title: 'Widget gratis de tiempos de espera en la frontera para tu sitio | Border Pulse',
    desc: 'Agrega los tiempos de espera oficiales de CBP a tu sitio. Copia y pega un cruce o una ciudad fronteriza, en español o inglés. Gratis, sin anuncios y sin registro.',
    h1: 'Widget gratis de tiempos de espera',
  },
};

export const CROSSING_SIZES = [
  { id: 'sm', w: 320, h: 180 },
  { id: 'md', w: 480, h: 220 },
  { id: 'wide', w: '100%', h: 200 },
];

// One row per crossing, plus the header, the source/freshness lines and the
// attribution bar, sized from the widget's fixed row and bar heights.
export function cityWidgetHeight(rowCount) {
  return 128 + 30 * Math.max(1, rowCount);
}

export function sizesFor(kind, rowCount = 1) {
  if (kind !== 'city') return CROSSING_SIZES;
  const h = cityWidgetHeight(rowCount);
  return [
    { id: 'sm', w: 320, h },
    { id: 'md', w: 480, h },
    { id: 'wide', w: '100%', h },
  ];
}

function normLang(lang) {
  return lang === 'es' ? 'es' : 'en';
}

function query({ theme, lang }) {
  const params = new URLSearchParams();
  if (theme === 'dark') params.set('theme', 'dark');
  if (normLang(lang) === 'es') params.set('lang', 'es');
  const qs = params.toString();
  return qs ? `?${qs}` : '';
}

/** Path of the widget page itself (served from /embed/, noindex). */
export function embedPath({ kind = 'crossing', id, theme = 'light', lang = 'en' }) {
  const base = kind === 'city' ? `/embed/city/${id}` : `/embed/${id}`;
  return `${base}${query({ theme, lang })}`;
}

/** The canonical, indexable page a widget credits. */
export function destinationUrl({ kind = 'crossing', id, lang = 'en' }) {
  const es = normLang(lang) === 'es';
  if (kind === 'city') return `${EMBED_ORIGIN}/${es ? 'ciudad' : 'city'}/${id}/`;
  return `${EMBED_ORIGIN}/${es ? 'cruce' : 'crossing'}/${id}/`;
}

/**
 * Link used inside the iframe. Tagged so a click from an embed shows up as its
 * own source in the analytics the site already runs, instead of as an internal
 * visit from borderpulse.com/embed.
 */
export function widgetClickUrl(target) {
  const u = new URL(target);
  u.searchParams.set('utm_source', 'widget');
  u.searchParams.set('utm_medium', 'embed');
  return u.toString();
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function attributionText(label, lang = 'en') {
  return normLang(lang) === 'es'
    ? { anchor: `Tiempos de espera en ${label}`, tail: ' por Border Pulse' }
    : { anchor: `${label} border wait times`, tail: ' by Border Pulse' };
}

/**
 * Copy-paste code: iframe + a visible attribution link. No script tag, no key.
 */
export function buildEmbedSnippet({ kind = 'crossing', id, label, theme = 'light', lang = 'en', size }) {
  const sizes = sizesFor(kind);
  const s = size || sizes[0];
  const src = `${EMBED_ORIGIN}${embedPath({ kind, id, theme, lang })}`;
  const width = s.w === '100%' ? '100%' : String(s.w);
  const name = label || id;
  const title = normLang(lang) === 'es' ? `Tiempo de espera: ${name}` : `${name} wait time`;
  const { anchor, tail } = attributionText(name, lang);
  const href = destinationUrl({ kind, id, lang });
  return [
    `<iframe src="${escapeHtml(src)}" title="${escapeHtml(title)}" width="${width}" height="${s.h}" style="border:0;max-width:100%" loading="lazy" referrerpolicy="strict-origin-when-cross-origin"></iframe>`,
    `<p style="margin:4px 0 0;font:12px system-ui,sans-serif"><a href="${escapeHtml(href)}">${escapeHtml(anchor)}</a>${escapeHtml(tail)}</p>`,
  ].join('\n');
}
