// Search copy for pages whose head is written in two places (the prerendered
// HTML and the React page). Kept out of homeMeta.js so the home bundle does
// not carry it. Limits: src/lib/searchSnippet.js; checked by
// scripts/test-search-snippets.mjs.
export const ABOUT_META = {
  en: {
    title: 'About BorderPulse: US-Mexico border wait times',
    description: 'BorderPulse is an independent, bilingual project showing reported northbound US-Mexico crossing waits from official CBP data, with 30 days of history.',
  },
  es: {
    title: 'Acerca de BorderPulse: esperas en la frontera',
    description: 'BorderPulse es un proyecto independiente y bilingüe con las esperas reportadas hacia EE.UU. en la frontera con México, con datos de CBP e historial de 30 días.',
  },
};

export function bestTimeIndexMeta(language = 'en', crossingCount = 0) {
  if (language === 'es') {
    return {
      title: 'Mejor hora para cruzar la frontera | BorderPulse',
      description: `Hora histórica más ligera por día${crossingCount ? ` en ${crossingCount} cruces` : ''}, con 30 días de datos CBP de auto estándar. No es un pronóstico.`,
    };
  }
  return {
    title: 'Best Time to Cross the US-Mexico Border | BorderPulse',
    description: `Historical lightest hour by weekday${crossingCount ? ` for ${crossingCount} crossings` : ''}, from the last 30 days of CBP standard-lane data. Not a forecast.`,
  };
}

export const ATLAS_META = {
  en: {
    title: 'Border Crossing Atlas: US-Mexico and Canada | BorderPulse',
    description: 'Interactive two-country Crossing Atlas: live CBP US-Mexico wait times across 42 ports plus the Canada-US BC/Washington pilot.',
  },
  es: {
    title: 'Atlas de cruces fronterizos: México y Canadá | BorderPulse',
    description: 'Atlas interactivo de cruces en Norteamérica: esperas en vivo de CBP EE.UU.-México en 42 garitas y el piloto Canadá-EE.UU.',
  },
};
