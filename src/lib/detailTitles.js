import { fitTitle } from './searchSnippet.js';

// Titles for the best-time, compare and walk-or-drive detail pages. Shared by
// the prerender (what search engines read) and the React pages (what the tab
// shows) so the two never drift. Candidates run longest meaning first;
// fitTitle keeps the first that fits in 60 characters, brand suffix included
// when there is room.
const shortName = (name) => String(name).split(' - ').pop();

export function bestTimeTitle(name, language = 'en') {
  return language === 'es'
    ? fitTitle([
      `Mejor hora para cruzar ${name}: hora por hora`,
      `Mejor hora para cruzar ${name}`,
      `Mejor hora para cruzar ${shortName(name)}`,
    ])
    : fitTitle([
      `Best time to cross ${name}: hour by hour`,
      `Best time to cross ${name}`,
      `Best time to cross ${shortName(name)}`,
    ]);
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
