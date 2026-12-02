// Search copy for the home pages and the pages whose head is written in two
// places (the prerendered HTML and the React page). One source here keeps the
// two from drifting. Every title fits TITLE_MAX and every description fits
// DESCRIPTION_MAX (src/lib/searchSnippet.js); scripts/test-search-snippets.mjs
// checks it.
export const ENGLISH_HOME = {
  title: 'US-Mexico Border Wait Times by Crossing | Border Pulse',
  description: 'Current US-Mexico border wait times from CBP, by crossing and lane: cars, Ready Lane, SENTRI and on foot. In English and Spanish.',
};

// Copy for the indexable Spanish home. The shared English URL keeps its own
// title in the shell and in the dashboard language effect.
export const SPANISH_HOME = {
  title: 'Garitas y puentes: tiempos de espera hoy | Border Pulse',
  description: 'Tiempos de espera reportados en garitas de la frontera EE.UU.-México. Datos oficiales de CBP hacia Estados Unidos, actualizados con regularidad.',
};

export const ABOUT_META = {
  en: {
    title: 'About Border Pulse: US-Mexico border wait times',
    description: 'Border Pulse is an independent, bilingual project showing reported northbound US-Mexico crossing waits from official CBP data, with 30 days of history.',
  },
  es: {
    title: 'Acerca de Border Pulse: esperas en la frontera',
    description: 'Border Pulse es un proyecto independiente y bilingüe con las esperas reportadas hacia EE.UU. en la frontera con México, con datos de CBP e historial de 30 días.',
  },
};

export function bestTimeIndexMeta(language = 'en', crossingCount = 0) {
  if (language === 'es') {
    return {
      title: 'Mejor hora para cruzar la frontera | Border Pulse',
      description: `Hora histórica más ligera por día${crossingCount ? ` en ${crossingCount} cruces` : ''}, con 30 días de datos CBP de auto estándar. Es un patrón, no un pronóstico.`,
    };
  }
  return {
    title: 'Best Time to Cross the US-Mexico Border | Border Pulse',
    description: `Historical lightest hour by weekday${crossingCount ? ` for ${crossingCount} crossings` : ''}, from the last 30 days of CBP standard-lane data. A pattern, not a forecast.`,
  };
}

export const ATLAS_META = {
  en: {
    title: 'Border Crossing Atlas: US-Mexico and Canada | Border Pulse',
    description: 'Interactive two-country Crossing Atlas: live CBP US-Mexico wait times across 42 ports plus the Canada-US BC/Washington pilot.',
  },
  es: {
    title: 'Atlas de cruces fronterizos: México y Canadá | Border Pulse',
    description: 'Atlas interactivo de cruces en Norteamérica: esperas en vivo de CBP EE.UU.-México en 42 garitas y el piloto Canadá-EE.UU.',
  },
};
