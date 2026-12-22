import {
  cityBestHours, cityReportMeta, cityReportRows, shortestStandard, shortestSummary, formatHourLabel, reportDateLabel, weekdayPlural, REPORT_CITIES,
} from '../../src/lib/cityReports.js';
import { cbpClock } from '../../src/lib/cbpClock.js';
import { cityGuideLinks } from '../../src/lib/crossingGuides.js';
import { bridgeCameraGuide } from '../../src/lib/cityShortcuts.js';

const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const COPY = {
  en: {
    fetched: 'Published snapshot, CBP feed checked:',
    disclaimer: 'This is a published snapshot, not a live feed. The interactive report on this page updates through the day. Each lane shows the time CBP reported it.',
    caption: name => `Reported waits to enter the U.S. from ${name}, by lane`,
    crossing: 'Crossing', lane: 'Lane', wait: 'Reported wait', open: 'Lanes open', clock: 'CBP report clock',
    closed: 'CBP reports it closed in this snapshot', missing: 'No wait reported by CBP in this snapshot',
    unavailable: 'unavailable', minutes: 'min', cameras: name => `See ${name} cameras`,
    consider: 'These are CBP reports, not our own measurement. Consider your lane, extra driving and destination: these numbers do not compare total trip time.',
    method: 'Data methodology', methodHref: '/methodology/',
    guides: 'Crossing guides',
    other: 'Other border cities', base: 'crossing', city: 'city',
    bestTitle: day => `Lightest hour on ${day}, last 30 days`,
    bestNote: 'Standard car lanes. The lowest median wait for the whole local day in the last 30 days of CBP reports. It is historical: the hour may already have passed, and it is not a forecast.',
    bestHour: 'Lightest hour', bestMedian: 'Median wait', bestNone: 'Not enough data',
  },
  es: {
    fetched: 'Instantánea publicada, consulta a CBP:',
    disclaimer: 'Esta es una instantánea publicada, no un feed en vivo. El reporte interactivo de esta página se actualiza durante el día. Cada carril muestra la hora en que CBP lo reportó.',
    caption: name => `Espera reportada para entrar a Estados Unidos desde ${name}, por carril`,
    crossing: 'Cruce', lane: 'Carril', wait: 'Espera reportada', open: 'Líneas abiertas', clock: 'Reloj del reporte de CBP',
    closed: 'CBP lo reporta cerrado en esta instantánea', missing: 'Sin espera reportada por CBP en esta instantánea',
    unavailable: 'no disponible', minutes: 'min', cameras: name => `Ver cámaras de ${name}`,
    consider: 'Son reportes de CBP, no una medición propia. Considera tu carril, el manejo extra y tu destino: estas cifras no comparan el tiempo total del viaje.',
    method: 'Metodología de los datos', methodHref: '/metodologia/',
    guides: 'Guías para cruzar',
    other: 'Otras ciudades fronterizas', base: 'cruce', city: 'ciudad',
    bestTitle: day => `Hora con menos fila los ${day}, últimos 30 días`,
    bestNote: 'Autos, fila normal. La menor mediana de espera del día local completo en los últimos 30 días de reportes de CBP. Es histórica: esa hora puede haber pasado y no es un pronóstico.',
    bestHour: 'Hora con menos fila', bestMedian: 'Espera mediana', bestNone: 'Sin datos suficientes',
  },
};

// Visible HTML for the city report before the app loads and when JavaScript is
// unavailable. Same rows and rules as the interactive page; the timestamp is
// the snapshot's own fetch time and is never rewritten into a live promise.
export function cityReportHtml(city, crossings, fetchedAt, lang = 'en', aggregatesBySlug = {}) {
  const l = lang === 'es' ? 'es' : 'en';
  const t = COPY[l];
  const meta = cityReportMeta(city, l);
  const guide = bridgeCameraGuide(city.id, l);
  const rows = cityReportRows(city, crossings, l);
  const cell = 'padding:10px;text-align:left;border-top:1px solid #e2e8f0';
  const body = rows.map(row => {
    const cams = row.cameras ? `<br><a href="/${t.base}/${esc(row.slug)}/#cameras" style="font-weight:normal">${esc(t.cameras(row.label))}</a>` : '';
    const name = `<a href="/${t.base}/${esc(row.slug)}/">${esc(row.label)}</a>${cams}`;
    if (row.closed || row.lanes.length === 0) {
      return `<tr><th scope="row" style="${cell}">${name}</th><td colspan="4" style="${cell}">${esc(row.closed ? t.closed : t.missing)}</td></tr>`;
    }
    return row.lanes.map((lane, i) => `<tr>${i === 0 ? `<th scope="rowgroup" rowspan="${row.lanes.length}" style="${cell};vertical-align:top">${name}</th>` : ''}<td style="${cell}">${esc(lane[l])}</td><td style="${cell}">${lane.wait} ${t.minutes}</td><td style="${cell}">${lane.lanesOpen ?? ''}</td><td style="${cell}">${esc(cbpClock(lane.updateTime, l) || t.unavailable)}</td></tr>`).join('');
  }).join('');
  const dated = reportDateLabel(fetchedAt, city, l);
  const reportDate = Number.isFinite(Date.parse(fetchedAt)) ? new Date(fetchedAt) : new Date();
  const best = cityBestHours(city, crossings, aggregatesBySlug, reportDate, l);
  const shortest = shortestStandard(rows);
  const summary = shortest ? shortestSummary(rows, shortest, l, { past: true }) : null;
  const bestRows = best.rows.map(row => `<tr><th scope="row" style="${cell}"><a href="/best-time/${esc(row.slug)}/">${esc(row.label)}</a></th>${row.hour == null
    ? `<td colspan="2" style="${cell}">${esc(t.bestNone)}</td>`
    : `<td style="${cell}">${esc(formatHourLabel(row.hour, l))}</td><td style="${cell}">${row.median} ${t.minutes}</td>`}</tr>`).join('');
  const bestTable = best.rows.some(row => row.hour != null)
    ? `<h2>${esc(t.bestTitle(weekdayPlural(best.day, l)))}</h2><p>${esc(t.bestNote)}</p><div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse"><thead><tr><th scope="col" style="${cell}">${esc(t.crossing)}</th><th scope="col" style="${cell}">${esc(t.bestHour)}</th><th scope="col" style="${cell}">${esc(t.bestMedian)}</th></tr></thead><tbody>${bestRows}</tbody></table></div>`
    : '';
  const others = REPORT_CITIES.filter(c => c.id !== city.id)
    .map(c => `<a href="/${t.city}/${c.id}/" style="display:inline-block;padding:12px 12px 12px 0">${esc(c.name)}</a>`).join(' ');
  const trips = city.tripGuides || {};
  const medical = city.medicalGuide && {
    to: `/blog/${city.medicalGuide[l]}/`,
    title: l === 'es' ? `Guía para ir al dentista, la farmacia o el médico en ${city.name}` : `Guide to a dentist, pharmacy or doctor visit in ${city.name}`,
  };
  const dayTrips = [
    trips.us && { to: `/blog/${trips.us[l]}/`, title: `${l === 'es' ? 'Paseos de un día desde' : 'Day trips from'} ${city.from[l]}` },
    trips.mx && { to: `/blog/${trips.mx[l]}/`, title: `${l === 'es' ? 'Paseos de un día desde' : 'Day trips from'} ${trips.mx.place ? trips.mx.place[l] : city.name}` },
  ];
  const guides = [medical, ...cityGuideLinks(city, l), ...dayTrips].filter(Boolean);
  const guideNav = guides.length
    ? `<nav aria-label="${esc(t.guides)}"><h2>${esc(t.guides)}</h2><ul>${guides.map(g => `<li><a href="${esc(g.to)}">${esc(g.title)}</a></li>`).join('')}</ul></nav>` : '';
  return `<main data-prerender="city-report" lang="${l}" style="max-width:900px;margin:0 auto;padding:24px;color:#0f172a;background:#fff;font-family:system-ui,sans-serif">
    <h1>${esc(meta.h1)}</h1>
    <p>${esc(meta.intro)}</p>
    ${guide ? `<p><a href="${esc(guide.href)}">${esc(guide.label)}</a></p>` : ''}
    <p>${esc(t.fetched)} <time datetime="${esc(fetchedAt)}">${esc(dated || fetchedAt || t.unavailable)}</time>. ${esc(t.disclaimer)}</p>
    ${summary ? `<p><strong>${esc(summary)}</strong></p>` : ''}
    <div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse"><caption style="text-align:left;padding:12px 0">${esc(t.caption(city.name))}</caption><thead><tr><th scope="col" style="${cell}">${esc(t.crossing)}</th><th scope="col" style="${cell}">${esc(t.lane)}</th><th scope="col" style="${cell}">${esc(t.wait)}</th><th scope="col" style="${cell}">${esc(t.open)}</th><th scope="col" style="${cell}">${esc(t.clock)}</th></tr></thead><tbody>${body}</tbody></table></div>
    <p>${esc(t.consider)} <a href="${t.methodHref}">${esc(t.method)}</a></p>
    ${bestTable}
    ${guideNav}
    <nav aria-label="${esc(t.other)}"><p>${esc(t.other)}:</p>${others}</nav>
  </main>`;
}
