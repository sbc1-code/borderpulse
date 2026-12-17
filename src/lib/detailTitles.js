import { fitTitle } from './searchSnippet.js';

// Titles for the comparison and walk-or-drive detail pages. Shared by
// the prerender (what search engines read) and the React pages (what the tab
// shows) so the two never drift. Candidates run longest meaning first;
// fitTitle keeps the first that fits in 60 characters, brand suffix included
// when there is room.
const shortName = (name) => String(name).split(' - ').pop();

export function compareDescription(a, b, language = 'en') {
  return language === 'es'
    ? `Compara ${a} y ${b}. Esperas de CBP en la fila normal de autos y medianas de 30 días.`
    : `Compare CBP waits at ${a} and ${b}. See standard car lane reports and 30-day medians.`;
}

export function walkOrDriveDescription(name, language = 'en') {
  if (name === 'San Ysidro') return language === 'es'
    ? 'Compara la fila peatonal y la de autos de Tijuana a San Diego. Ajusta los minutos de estacionamiento y caminata para decidir cómo cruzar por San Ysidro.'
    : 'Compare San Ysidro pedestrian and car waits from Tijuana to San Diego. Adjust the time you need to park and walk, then compare your totals.';
  return language === 'es'
    ? `Compara las esperas de CBP a pie y en auto en ${name}. Incluye el tiempo para estacionarte y caminar.`
    : `Compare CBP pedestrian and vehicle waits at ${name}. Factor in parking and walking time to decide how to cross.`;
}

export function compareTitle(nameA, nameB, language = 'en') {
  const a = shortName(nameA);
  const b = shortName(nameB);
  return language === 'es'
    ? fitTitle([
      `${nameA} vs ${nameB}: esperas reportadas`,
      `${nameA} vs ${nameB}`,
      `${a} vs ${b}: esperas reportadas`,
      `${a} vs ${b}`,
    ])
    : fitTitle([
      `${nameA} vs ${nameB}: reported waits`,
      `${nameA} vs ${nameB}`,
      `${a} vs ${b}: reported waits`,
      `${a} vs ${b}`,
    ]);
}

export function walkOrDriveTitle(name, language = 'en') {
  if (name === 'San Ysidro') return fitTitle([language === 'es'
    ? 'San Ysidro: fila peatonal y en auto'
    : 'San Ysidro pedestrian wait time vs. driving']);
  return language === 'es'
    ? fitTitle([
      `¿A pie o en auto en ${name}? Esperas de CBP`,
      `¿A pie o en auto en ${name}?`,
      `¿A pie o en auto en ${shortName(name)}?`,
    ])
    : fitTitle([
      `Walk or drive across ${name}? CBP waits`,
      `Walk or drive across ${name}?`,
      `Walk or drive at ${shortName(name)}?`,
    ]);
}
