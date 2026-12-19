// Search copy for the home pages and the pages whose head is written in two
// places (the prerendered HTML and the React page). One source here keeps the
// two from drifting. Every title fits TITLE_MAX and every description fits
// DESCRIPTION_MAX (src/lib/searchSnippet.js); scripts/test-search-snippets.mjs
// checks it.
export const ENGLISH_HOME = {
  title: 'US-Mexico Border Wait Times Today, from CBP | BorderPulse',
  description: 'Current US-Mexico border wait times from CBP, by crossing and lane: cars, Ready Lane, SENTRI and on foot. In English and Spanish.',
};

// Copy for the indexable Spanish home. The shared English URL keeps its own
// title in the shell and in the dashboard language effect.
export const SPANISH_HOME = {
  title: 'Garitas y puentes: tiempos de espera hoy | BorderPulse',
  description: 'Tiempos de espera reportados en garitas de la frontera EE.UU.-México. Datos oficiales de CBP hacia Estados Unidos, actualizados con regularidad.',
};
