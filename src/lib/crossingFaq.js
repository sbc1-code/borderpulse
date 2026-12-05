// The crossing page FAQ, written once for both places it appears: the visible
// "Questions about" list (src/pages/CrossingDetail.jsx) and the FAQPage
// structured data baked into the prerendered page (scripts/prerender.mjs).
// Each answer is a list of parts: plain strings, or { text, href } for a link.
// The visible list renders the links; the structured data gets the same words
// as plain text (faqText). Same data in, same words out.
//
// Answers lead with the direct answer (the number, yes or no) because that is
// what search snippets and AI answers quote. Every number names the CBP report
// it came from, so a prerendered answer is dated and never reads as live.
// Kept small and free of React: it ships with the crossing page.
import { cbpClock } from './cbpClock.js';
import { postedHoursText, snapshotStamp } from './postedHours.js';
import { standardPassengerWait } from './standardPassengerWait.js';
import { cameraSourceFor } from './cameras.js';
import { reportCityForSlug, formatHourLabel } from './reportCities.js';
import { crossingName } from './crossingEsNames.js';
import { SOUTHBOUND_GUIDE } from './southboundGuides.js';
import { getPortTimezone } from '../components/utils/crossingMeta.js';

const ALWAYS_OPEN = /^24\s*hrs?\s*\/\s*day$/i;
const HOLIDAYS = { en: 'Hours can change on U.S. federal holidays.', es: 'El horario puede cambiar en días festivos federales de EE.UU.' };

export const faqText = (parts) => parts.map((part) => (typeof part === 'string' ? part : part.text)).join('');

// "A, B and C" / "A, B y C", as parts, so names can stay links.
function linkedList(items, es) {
  const out = [];
  items.forEach((item, i) => {
    if (i > 0) out.push(i === items.length - 1 ? (es ? ' y ' : ' and ') : ', ');
    out.push(item);
  });
  return out;
}

function currentWait(crossing, name, es, fetchedAt) {
  const minutes = standardPassengerWait(crossing);
  const q = es ? `¿Cuáles son los tiempos de espera actuales en ${name}?` : `What are the current wait times at ${name}?`;
  if (minutes == null) {
    return { q, a: [es
      ? `Border Pulse toma el tiempo de espera más reciente de ${name} de U.S. Customs and Border Protection (CBP) con regularidad.`
      : `Border Pulse pulls the latest wait time for ${name} from U.S. Customs and Border Protection on a regular schedule.`] };
  }
  const lane = crossing.lanes.passenger_standard;
  const open = typeof lane.lanes_open === 'number' && lane.lanes_open > 0 ? lane.lanes_open : null;
  const raw = String(lane.update_time || '').trim();
  const stamp = snapshotStamp(fetchedAt, es ? 'es' : 'en', getPortTimezone(crossing));
  if (es) {
    const clock = cbpClock(raw, 'es');
    // cbpClock returns the text unchanged when it is not a plain clock.
    const lead = raw && clock !== raw ? `A la${/^1:/.test(clock) ? '' : 's'} ${clock}, CBP reportó` : 'CBP reportó';
    const lanes = open ? `, con ${open} ${open === 1 ? 'carril abierto' : 'carriles abiertos'}` : '';
    const when = raw && clock === raw ? ` Hora del reporte de CBP: ${raw}.` : '';
    const checked = stamp ? ` Border Pulse consultó a CBP el ${stamp}.` : '';
    return { q, a: [`${lead} ${minutes} ${minutes === 1 ? 'minuto' : 'minutos'} para autos estándar en ${name}${lanes}.${when}${checked} La espera cambia durante el día; revisa el reporte más reciente antes de salir.`] };
  }
  const clock = raw.replace(/^at\s+/i, '');
  const lead = clock ? `At ${clock}, CBP reported` : 'CBP reported';
  const lanes = open ? `, with ${open} ${open === 1 ? 'lane' : 'lanes'} open` : '';
  const checked = stamp ? ` Border Pulse checked CBP on ${stamp}.` : '';
  return { q, a: [`${lead} ${minutes} ${minutes === 1 ? 'minute' : 'minutes'} for standard passenger cars at ${name}${lanes}.${checked} Waits change through the day, so check the latest report before you leave.`] };
}

function hours(crossing, name, es) {
  const posted = String(crossing.hours || '').trim();
  if (ALWAYS_OPEN.test(posted)) {
    return es
      ? { q: `¿${name} abre las 24 horas?`, a: [`Sí. ${name} abre las 24 horas del día, según CBP. ${HOLIDAYS.es}`] }
      : { q: `Is ${name} open 24 hours?`, a: [`Yes. ${name} is open 24 hours a day, per CBP. ${HOLIDAYS.en}`] };
  }
  if (!posted) {
    return es
      ? { q: `¿Cuál es el horario de ${name}?`, a: [`Consulta el horario oficial de CBP para ${name}. ${HOLIDAYS.es}`] }
      : { q: `What hours is ${name} open?`, a: [`Check the official CBP hours for ${name}. ${HOLIDAYS.en}`] };
  }
  if (es) {
    const text = postedHoursText(posted, 'es');
    return { q: `¿Cuál es el horario de ${name}?`, a: [`Horario publicado por CBP para ${name}: ${text}${text.endsWith('.') ? '' : '.'} No abre las 24 horas. ${HOLIDAYS.es}`] };
  }
  const range = /^[^-]+-[^-]+$/.test(posted);
  return { q: `What hours is ${name} open?`, a: [`${range ? `${name} is open ${posted}, per the hours CBP posts.` : `Official hours posted by CBP for ${name}: ${posted}.`} It is not open 24 hours. ${HOLIDAYS.en}`] };
}

// Other crossings from the same city, named without ranking them. Which is
// quicker changes by the hour, so the answer points to the current reports.
// Spanish answers use the names the Spanish city report uses (crossingEsNames.js);
// a crossing without one keeps its English label.
function sameCity(slug, es, pages) {
  const city = reportCityForSlug(slug);
  const rows = (city?.crossings || [])
    .filter(([s]) => s === slug || !pages || pages.has(s))
    .map(([s, label]) => [s, crossingName(s, label, es ? 'es' : 'en')]);
  if (rows.length < 2) return null;
  const names = rows.map(([s, label]) => (s === slug ? label : { text: label, href: `/${es ? 'cruce' : 'crossing'}/${s}/` }));
  const report = { text: es ? `reporte de ${city.name}` : `${city.name} report`, href: `/${es ? 'ciudad' : 'city'}/${city.id}/` };
  if (es) {
    const term = city.term.replace(/s$/, '');
    const list = linkedList(names, true);
    // Spanish "y" becomes "e" before an i sound ("Hidalgo e Isleta").
    const last = rows[rows.length - 1][1];
    if (/^h?i/i.test(last)) list[list.length - 2] = ' e ';
    return {
      q: `¿Qué ${term} de ${city.name} me conviene?`,
      a: [`Border Pulse reporta ${rows.length} ${city.term} de ${city.name} hacia EE.UU.: `, ...list, '. Cada cruce tiene sus propios carriles, horario publicado y tiempo de espera; compara el reporte más reciente de CBP de cada uno en el ', report, '.'],
    };
  }
  return {
    q: `Which ${city.name} crossing should I use?`,
    a: [`Border Pulse reports ${rows.length} crossings into the U.S. from ${city.name}: `, ...linkedList(names, false), '. Each has its own lanes, posted hours and wait, so compare the latest CBP report for each one on the ', report, '.'],
  };
}

// CBP posts waits into the U.S. only, and searchers ask for the line into
// Mexico. Only crossings with their own southbound guide get this question,
// and the answer says only what that guide says: no number, a pointer to it.
function southbound(crossing, es) {
  const guide = SOUTHBOUND_GUIDE[String(crossing.port_number)];
  if (!guide) return null;
  return es ? {
    q: '¿Cómo veo la fila para salir a México en San Luis?',
    a: ['CBP publica la espera solo para entrar a EE.UU.; ninguna fuente oficial publica cuántos minutos tarda la fila para salir a México. Lo más cercano a un dato en vivo son las cámaras de la Ciudad de San Luis sobre Main Street, la calle por la que se sale a México. La ', { text: 'guía de la fila para salir a México', href: `/blog/${guide.es}/` }, ' tiene el enlace a esas cámaras y la última vuelta antes de México, en Urtuzuastegui y Main Street.'],
  } : {
    q: 'How do I see the southbound line into Mexico at San Luis?',
    a: ['CBP posts wait times for entering the U.S. only, and no official source posts how long the southbound line into Mexico takes. The closest live reading is the City of San Luis cameras on Main Street, the street you take to Mexico. The ', { text: 'southbound line guide', href: `/blog/${guide.en}/` }, ' links those cameras and the last U-turn before Mexico, at Urtuzuastegui and Main Street.'],
  };
}

function camera(crossing, name, es) {
  const source = cameraSourceFor(crossing.port_number);
  if (!source) return null;
  const section = { text: es ? 'sección de cámaras' : 'cameras section', href: '#cameras' };
  const q = es ? `¿Hay cámara en vivo en ${name}?` : `Is there a live camera at ${name}?`;
  // "The City of Laredo publishes", "La ciudad de Laredo publica", "Caltrans publishes".
  const city = /^City of (.+)$/.exec(source.owner);
  const owner = source.owner === 'Caltrans' ? 'Caltrans'
    : es ? (city ? `La ciudad de ${city[1]}` : `El ${source.owner}`) : `The ${source.owner}`;
  if (source.kind === 'approach') {
    return { q, a: es
      ? [`${owner} publica una cámara de la vía de acceso en EE.UU. hacia ${name}; está en la `, section, ' de esta página. Muestra caminos de EE.UU., no la fila de inspección de México hacia EE.UU.']
      : [`${owner} publishes a camera on the U.S. road approach to ${name}, shown in the `, section, ' of this page. It shows U.S. roads, not the inspection line from Mexico into the U.S.'] };
  }
  if (source.stills) {
    return { q, a: es
      ? [`${owner} publica imágenes fijas de ${name} que actualiza la propia ciudad; están en la `, section, ' de esta página. No es video en vivo.']
      : [`${owner} publishes still images of ${name}, refreshed by the city, shown in the `, section, ' of this page. They are not live video.'] };
  }
  if (source.kind === 'external') {
    return { q, a: es
      ? [`${owner} publica cámaras para ${name} en su propio sitio; la `, section, ' de esta página tiene el enlace. El acceso y la disponibilidad de la cámara los controla el proveedor.']
      : [`${owner} publishes camera views for ${name} on its own site; the `, section, ' of this page links to it. Camera access and availability are controlled by the provider.'] };
  }
  return { q, a: es
    ? [`Sí. ${owner} publica cámaras en vivo de ${name}; están en la `, section, ' de esta página. El acceso y la disponibilidad de la cámara los controla el proveedor.']
    : [`Yes. ${owner} publishes live camera views of ${name}, shown in the `, section, ' of this page. Camera access and availability are controlled by the provider.'] };
}

function historical(aggregate, name, es) {
  const hour = aggregate?.overall_best_hour;
  if (!Number.isInteger(hour)) return null;
  const median = aggregate.overall_best_median;
  if (!Number.isFinite(median)) return null;
  return es ? {
    q: `¿Qué muestra el patrón histórico de espera en ${name}?`,
    a: [`Los últimos 30 días de datos de CBP para autos estándar muestran el punto más bajo alrededor de la${hour % 12 === 1 ? '' : 's'} ${formatHourLabel(hour, 'es')} en ${name} (mediana de ${median} min). Este patrón de día completo incluye horas ya pasadas y no es un pronóstico.`],
  } : {
    q: `What does the historical wait pattern show at ${name}?`,
    a: [`The last 30 days of standard-passenger CBP data show an overall historical low around ${formatHourLabel(hour, 'en')} at ${name} (median ${median} min). This full-day pattern includes hours already passed and is not a forecast.`],
  };
}

function lanes(crossing, name, es) {
  const l = crossing.lanes || {};
  // Closed and N/A lanes keep their objects; they are not listed.
  const listed = (lane) => lane && typeof lane === 'object'
    && !['lanes closed', 'n/a'].includes(String(lane.status || '').trim().toLowerCase());
  const list = [];
  if (listed(l.passenger_sentri)) list.push('SENTRI');
  if (listed(l.passenger_ready)) list.push('Ready Lane');
  if (listed(l.pedestrian_standard) || listed(l.pedestrian_ready)) list.push(es ? 'peatonal' : 'pedestrian');
  if (listed(l.commercial_standard) || listed(l.commercial_fast)) list.push(es ? 'comercial' : 'commercial');
  if (!list.length) return null;
  return es
    ? { q: `¿Qué carriles están disponibles en ${name}?`, a: [`${name} reporta datos para pasajero estándar más: ${list.join(', ')}.`] }
    : { q: `What lanes are available at ${name}?`, a: [`${name} reports data for standard passenger plus: ${list.join(', ')}.`] };
}

// At most six questions, in this order. `pages` (optional) is the set of
// crossing slugs that have a page; other crossings are not linked or named.
// Lanes comes last, so a page with all seven (San Luis II, with its southbound
// question) drops lanes and keeps the rest.
export function crossingFaq(crossing, { lang = 'en', slug = null, aggregate = null, fetchedAt = null, pages = null } = {}) {
  const es = lang === 'es';
  const name = crossing.name;
  return [
    currentWait(crossing, name, es, fetchedAt),
    hours(crossing, name, es),
    slug ? sameCity(slug, es, pages) : null,
    camera(crossing, name, es),
    historical(aggregate, name, es),
    southbound(crossing, es),
    lanes(crossing, name, es),
  ].filter(Boolean).slice(0, 6);
}

// The FAQPage structured data for the same questions, answers as plain text.
export function crossingFaqJsonLd(items) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: { '@type': 'Answer', text: faqText(item.a) },
    })),
  };
}
