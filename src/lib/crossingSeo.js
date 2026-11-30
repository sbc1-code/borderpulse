import { crossingDisplayName } from './crossingNames.js';

// How people actually search for a crossing (Search Console queries), used in
// titles, descriptions and the page heading. The Mexican twin city goes in
// parentheses because the top Google results for these crossings name it and
// searchers use it. A value can be { en, es } when Spanish searchers use a
// different name. Unlisted crossings fall back to the display name.
const SEARCH_NAMES = {
  '250201': 'Andrade (Los Algodones)',
  '250601': { en: 'Otay Mesa (Tijuana)', es: 'la garita de Otay (Tijuana)' },
  '250501': 'Tecate',
  '250302': 'Calexico West (Mexicali)',
  '260801': { en: 'San Luis, AZ (San Luis Río Colorado)', es: 'San Luis Río Colorado (San Luis, AZ)' },
  '260201': 'Lukeville (Sonoyta)',
  '230503': { en: 'Anzalduas International Bridge (Mission-Reynosa)', es: 'el puente Anzaldúas (Mission-Reynosa)' },
  '230501': { en: 'Hidalgo International Bridge (McAllen-Reynosa)', es: 'el puente Hidalgo (McAllen-Reynosa)' },
  '230902': { en: 'Donna International Bridge (Río Bravo)', es: 'el puente Donna (Río Bravo)' },
  '230901': 'Progreso International Bridge',
  '535503': { en: 'Los Indios International Bridge (Lucio Blanco)', es: 'el puente Los Indios (Lucio Blanco)' },
  '535502': 'Veterans International Bridge (Brownsville)',
  '535504': 'Gateway International Bridge (Brownsville)',
  '535501': 'B&M Bridge (Brownsville)',
  '230301': { en: 'Eagle Pass Bridge 1 (Piedras Negras)', es: 'el Puente 1 Piedras Negras-Eagle Pass' },
  '230302': { en: 'Eagle Pass Bridge 2 (Piedras Negras)', es: 'el Puente 2 Piedras Negras-Eagle Pass' },
  '240201': { en: 'Bridge of the Americas (BOTA) El Paso-Juárez', es: 'el Puente de las Américas (BOTA) Juárez-El Paso' },
  '240801': { en: 'Santa Teresa Port of Entry (San Jerónimo)', es: 'el puente Santa Teresa (San Jerónimo)' },
  '240401': 'Tornillo Port of Entry (Marcelino Serna)',
  '240301': 'Presidio Port of Entry',
  '260401': 'Nogales DeConcini',
  '260402': 'Nogales Mariposa',
  '260403': 'Nogales Morley Gate',
};
export function crossingSearchName(crossing, language = 'en') {
  const entry = SEARCH_NAMES[String(crossing?.port_number)];
  if (!entry) return crossingDisplayName(crossing, language);
  return typeof entry === 'string' ? entry : (entry[language] || entry.en);
}
const hasPlaceWord = (name) => /bridge|port of entry|puente|garita/i.test(name);

// Heading for the crossing page and its prerendered snapshot. Spanish names
// that start with an article read naturally after "en".
export function crossingSearchHeading(crossing, language = 'en') {
  const name = crossingSearchName(crossing, language);
  return language === 'es' ? `Tiempos de espera en ${name}` : `${name}${hasPlaceWord(name) ? '' : ' border'} wait times`;
}

// Title mirrors the query shape: "<crossing> border wait times today".
export function crossingSearchTitle(crossing, language = 'en', hasCameras = false) {
  const name = crossingSearchName(crossing, language);
  const enCamera = hasCameras === 'approach' ? ' & road cameras' : hasCameras === 'external' ? ' & camera sources' : hasCameras ? ' & cameras' : '';
  const esCamera = hasCameras === 'approach' ? ' y cámaras viales' : hasCameras === 'external' ? ' y fuentes de cámaras' : hasCameras ? ' y cámaras' : '';
  return language === 'es'
    ? `Tiempos de espera en ${name} hoy${esCamera} | Border Pulse`
    : `${name}${hasPlaceWord(name) ? '' : ' border'} wait times today${enCamera} | Border Pulse`;
}

// Posted CBP hours in the words a searcher uses ("lukeville border hours").
function postedHours(hours, language) {
  const text = String(hours || '').trim();
  if (!text) return null;
  if (/24\s*h/i.test(text)) return language === 'es' ? 'abierto 24 horas' : 'open 24 hours';
  return language === 'es' ? `horario publicado ${text}` : `posted hours ${text}`;
}

// One description for the prerendered page and the client, built from the
// crossing's own data: its search name, posted hours, its historical quietest
// hour, cameras. The answer a searcher wants comes first, short enough that
// Google shows it whole.
export function crossingSearchDescription(crossing, language = 'en', { bestHour = null, hasCameras = false } = {}) {
  const name = crossingSearchName(crossing, language);
  const hour = Number.isInteger(bestHour) ? `${bestHour % 12 || 12} ${bestHour >= 12 ? 'PM' : 'AM'}` : null;
  const hours = postedHours(crossing?.hours, language);
  if (language === 'es') {
    return `Fila y tiempo de espera actual en ${name} según CBP, por carril${hours ? `, ${hours}` : ''}.${hour ? ` Espera típica más corta en 30 días: cerca de las ${hour}.` : ''}${hasCameras ? ' Con cámaras.' : ''}`;
  }
  return `Current ${name} wait time from CBP, by lane${hours ? `, ${hours}` : ''}.${hour ? ` Shortest typical wait in the last 30 days: around ${hour}.` : ''}${hasCameras ? ' Nearby cameras.' : ''}`;
}
