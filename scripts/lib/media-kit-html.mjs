// The one-page media kit: /media-kit/ and /kit-de-medios/. A static page built
// by prerender.mjs, with no app script (only the Umami pageview tag every page has), so it opens fast, prints to one sheet
// and can be sent as a link. Figures and the offer come from src/lib/audience.js,
// the same file the advertise page reads. noindex: the figures date, and the
// advertise page is the one meant for search.
import { AUDIENCE, AUDIENCE_READ, OFFER, SPONSOR_EMAIL, MEDIA_KIT_PATHS, ADVERTISE_PATHS } from '../../src/lib/audience.js';
import { CITIES, CATEGORIES, LISTING_PRICE_USD } from '../../src/lib/sponsors.js';

const BASE = 'https://borderpulse.com';

// The kit's month follows the date the figures were read, so a refresh of
// audience.js moves it too.
function monthLabel(lang) {
  const s = new Date(`${AUDIENCE_READ}T12:00:00Z`).toLocaleDateString(lang === 'es' ? 'es-MX' : 'en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  return s.charAt(0).toUpperCase() + s.slice(1);
}

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const COPY = {
  en: {
    title: 'Media kit | BorderPulse',
    desc: 'BorderPulse audience figures, where a sponsored listing shows, what it includes and what it costs.',
    kicker: 'Media kit',
    h1: 'Sponsor a spot on BorderPulse',
    intro: 'BorderPulse shows official CBP wait times for U.S.-Mexico border crossings, in English and Spanish. It is free to use. Local businesses can sponsor a listing.',
    whereTitle: 'Where your card shows',
    from: 'from',
    cityPage: 'Plus the city’s own page on BorderPulse.',
    getTitle: 'What a listing includes',
    rulesTitle: 'The rules',
    priceTitle: 'Price',
    price: `$${LISTING_PRICE_USD} a month`,
    priceNote: 'Billed monthly through Stripe. Cancel any time.',
    categoriesTitle: 'Categories',
    exampleLabel: 'Sponsored · Dentist',
    exampleName: 'Your business name',
    exampleCity: 'Your city',
    exampleActions: ['Message on WhatsApp', 'Visit site'],
    exampleNote: 'Example card. Your name, services and links go here.',
    nextTitle: 'Next step',
    next: 'Pick an open spot and pay on the advertise page, or write first with questions.',
    otherLang: 'Versión en español',
  },
  es: {
    title: 'Kit de medios | BorderPulse',
    desc: 'Cifras de audiencia de BorderPulse, dónde aparece un anuncio patrocinado, qué incluye y cuánto cuesta.',
    kicker: 'Kit de medios',
    h1: 'Patrocina un espacio en BorderPulse',
    intro: 'BorderPulse muestra los tiempos de espera oficiales de CBP en los cruces entre EE. UU. y México, en inglés y español. Es gratis. Los negocios locales pueden patrocinar un espacio.',
    whereTitle: 'Dónde aparece tu tarjeta',
    from: 'desde',
    cityPage: 'Además, la página de la ciudad en BorderPulse.',
    getTitle: 'Qué incluye un anuncio',
    rulesTitle: 'Las reglas',
    priceTitle: 'Precio',
    price: `$${LISTING_PRICE_USD} dólares al mes`,
    priceNote: 'Cobro mensual con Stripe. Cancela cuando quieras.',
    categoriesTitle: 'Categorías',
    exampleLabel: 'Patrocinado · Dentista',
    exampleName: 'Nombre de tu negocio',
    exampleCity: 'Tu ciudad',
    exampleActions: ['Escribir por WhatsApp', 'Ver sitio'],
    exampleNote: 'Tarjeta de ejemplo. Aquí van tu nombre, tus servicios y tus enlaces.',
    nextTitle: 'Siguiente paso',
    next: 'Elige un espacio libre y paga en la página de anuncios, o escríbenos antes con tus dudas.',
    otherLang: 'English version',
  },
};

const CSS = `
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%}
body{margin:0;background:#f8fafc;color:#0f172a;font:15px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif}
.sheet{max-width:820px;margin:0 auto;padding:24px 16px 40px}
.top{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}
.brand{display:flex;align-items:center;gap:8px;font-weight:700;font-size:17px;color:#0f172a;text-decoration:none}
.brand img{width:28px;height:28px}
.kicker{font:600 11px/1.4 ui-monospace,SFMono-Regular,Menlo,monospace;letter-spacing:.08em;text-transform:uppercase;color:#047857}
.lang{font-size:14px;color:#047857}
h1{font-size:28px;line-height:1.2;margin:18px 0 8px}
h2{font-size:15px;margin:0 0 8px}
p{margin:0}
.intro{color:#334155;max-width:62ch}
.card{background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:16px;margin-top:14px}
.stats{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin:0}
.stat{background:#f1f5f9;border-radius:8px;padding:10px 12px;display:flex;flex-direction:column}
.stat dd{order:-1;margin:0;font-size:24px;font-weight:800;font-variant-numeric:tabular-nums}
@media (max-width:359px){.stat dd{font-size:20px}}
.stat dt{font-size:12px;color:#475569}
.small{font-size:12px;color:#475569;margin-top:6px}
.cols{display:grid;gap:14px}
ul{margin:0;padding-left:18px}
li{margin:3px 0}
.cities li{margin:5px 0}
.price{font-size:22px;font-weight:800}
.example{border:1px solid #6ee7b7;border-left:4px solid #059669;background:#ecfdf5;border-radius:12px;padding:14px}
.example .label{font:600 11px/1.4 ui-monospace,SFMono-Regular,Menlo,monospace;letter-spacing:.06em;text-transform:uppercase;color:#065f46}
.example .name{font-size:18px;font-weight:700;margin-top:2px}
.btns{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}
.btns span{border:1px solid #cbd5e1;border-radius:6px;padding:6px 10px;font-size:13px;background:#fff}
.cta{display:flex;flex-wrap:wrap;gap:10px;margin-top:10px}
.cta a{display:inline-flex;align-items:center;min-height:44px;padding:0 14px;border-radius:8px;font-weight:600;text-decoration:none}
.cta .primary{background:#047857;color:#fff}
.cta .secondary{border:1px solid #047857;color:#047857;background:#fff}
a{color:#047857}
@media (min-width:700px){
  .stats{grid-template-columns:repeat(4,minmax(0,1fr))}
  .cols{grid-template-columns:1fr 1fr}
}
@media print{
  @page{size:letter;margin:.4in}
  body{background:#fff;font-size:10.5px;line-height:1.4}
  .sheet{max-width:none;padding:0}
  .lang,.example{display:none}
  .kicker{margin-top:8px!important}
  h1{font-size:20px;margin:4px 0 2px}
  h2{font-size:12px;margin-bottom:4px}
  li,.cities li{margin:1px 0}
  .price{font-size:16px}
  .card{padding:8px 10px;margin-top:6px;break-inside:avoid}
  .stats{grid-template-columns:repeat(4,minmax(0,1fr))}
  .cols{grid-template-columns:1fr 1fr;gap:8px}
  .stat dd{font-size:18px}
  .cta a{min-height:0;padding:4px 0;border:0;background:none;color:#047857}
  .cta .primary::after,.cta .secondary::after{content:" (" attr(data-print) ")";font-weight:400}
}
`;

export function mediaKitHead(lang) {
  const other = lang === 'es' ? 'en' : 'es';
  return {
    canonical: `${BASE}${MEDIA_KIT_PATHS[lang]}`,
    hreflangs: [
      { lang: 'en', href: `${BASE}${MEDIA_KIT_PATHS.en}` },
      { lang: 'es', href: `${BASE}${MEDIA_KIT_PATHS.es}` },
      { lang: 'x-default', href: `${BASE}${MEDIA_KIT_PATHS.en}` },
    ],
    other,
  };
}

export function mediaKitHtml(lang = 'en') {
  const l = lang === 'es' ? 'es' : 'en';
  const t = COPY[l];
  const a = AUDIENCE[l];
  const o = OFFER[l];
  const head = mediaKitHead(l);
  const advertise = ADVERTISE_PATHS[l];
  const cities = CITIES.map((c) => `<li><strong>${esc(c.name)}</strong> (${t.from} ${esc(c.from[l])}): ${c.crossings.map(([, name]) => esc(name)).join(', ')}</li>`).join('');
  const list = (items) => `<ul>${items.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>`;
  return `<!doctype html>
<html lang="${l}">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${esc(t.title)}</title>
<meta name="description" content="${esc(t.desc)}" />
<meta name="robots" content="noindex, follow" />
<link rel="canonical" href="${esc(head.canonical)}" />
${head.hreflangs.map((h) => `<link rel="alternate" hreflang="${h.lang}" href="${esc(h.href)}" />`).join('\n')}
<link rel="icon" type="image/svg+xml" href="/favicon.svg?v=2" />
<meta name="theme-color" content="#047857" />
<style>${CSS}</style>
<script defer src="https://cloud.umami.is/script.js" data-website-id="5ffb319b-ea3b-45da-96bb-ef45814f852d"></script>
</head>
<body>
<main class="sheet" data-read="${AUDIENCE_READ}">
  <div class="top">
    <a class="brand" href="${l === 'es' ? '/es/' : '/'}"><img src="/favicon.svg?v=2" alt="" />BorderPulse</a>
    <a class="lang" href="${MEDIA_KIT_PATHS[head.other]}" hreflang="${head.other}">${esc(t.otherLang)}</a>
  </div>
  <p class="kicker" style="margin-top:18px">${esc(t.kicker)} · ${esc(monthLabel(lang))}</p>
  <h1>${esc(t.h1)}</h1>
  <p class="intro">${esc(t.intro)}</p>

  <section class="card" aria-labelledby="audience">
    <h2 id="audience">${esc(a.title)}</h2>
    <dl class="stats">${a.stats.map((s) => `<div class="stat"><dt>${esc(s.label)}</dt><dd>${esc(s.value)}</dd></div>`).join('')}</dl>
    <p style="margin-top:8px">${esc(a.growth)}</p>
    <p>${esc(a.split)}</p>
    <p class="small">${esc(a.note)}</p>
  </section>

  <div class="cols">
    <section class="card" aria-labelledby="where">
      <h2 id="where">${esc(t.whereTitle)}</h2>
      <ul class="cities">${cities}</ul>
      <p class="small">${esc(t.cityPage)}</p>
    </section>
    <section class="card" aria-labelledby="price">
      <h2 id="price">${esc(t.priceTitle)}</h2>
      <p class="price">${esc(t.price)}</p>
      <p class="small">${esc(t.priceNote)}</p>
      <h2 style="margin-top:12px">${esc(t.categoriesTitle)}</h2>
      <p>${CATEGORIES.map((c) => esc(c[l])).join(' · ')}</p>
      <div class="example" style="margin-top:12px">
        <p class="label">${esc(t.exampleLabel)}</p>
        <p class="name">${esc(t.exampleName)}</p>
        <p style="font-size:14px">${esc(t.exampleCity)}</p>
        <div class="btns">${t.exampleActions.map((x) => `<span>${esc(x)}</span>`).join('')}</div>
        <p class="small">${esc(t.exampleNote)}</p>
      </div>
    </section>
  </div>

  <div class="cols">
    <section class="card" aria-labelledby="includes">
      <h2 id="includes">${esc(t.getTitle)}</h2>
      ${list(o.get)}
    </section>
    <section class="card" aria-labelledby="rules">
      <h2 id="rules">${esc(t.rulesTitle)}</h2>
      ${list(o.rules)}
    </section>
  </div>

  <section class="card" aria-labelledby="next">
    <h2 id="next">${esc(t.nextTitle)}</h2>
    <p>${esc(t.next)}</p>
    <div class="cta">
      <a class="primary" href="${advertise}" data-print="borderpulse.com${advertise}">${esc(l === 'es' ? 'Ver espacios libres' : 'See open spots')}</a>
      <a class="secondary" href="mailto:${SPONSOR_EMAIL}" data-print="${SPONSOR_EMAIL}">${esc(l === 'es' ? 'Escríbenos' : 'Email us')}</a>
    </div>
  </section>
</main>
</body>
</html>
`;
}
