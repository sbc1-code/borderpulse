// The city reports, as id and name only, for the site shell (footer links and
// the Cities shortcut). The full records, with crossings and time zones, live
// in cityReports.js; importing that here would put its whole dependency graph
// in the entry chunk of every page. scripts/test-report-city-links.mjs fails
// if the two lists drift apart.
export const REPORT_CITY_LINKS = [
  { id: 'tijuana', name: 'Tijuana' },
  { id: 'mexicali', name: 'Mexicali' },
  { id: 'algodones', name: 'Los Algodones' },
  { id: 'san-luis-rio-colorado', name: 'San Luis Río Colorado' },
  { id: 'nogales', name: 'Nogales' },
  { id: 'juarez', name: 'Ciudad Juárez' },
  { id: 'piedras-negras', name: 'Piedras Negras' },
  { id: 'nuevo-laredo', name: 'Nuevo Laredo' },
  { id: 'reynosa', name: 'Reynosa' },
  { id: 'progreso', name: 'Nuevo Progreso' },
  { id: 'matamoros', name: 'Matamoros' },
];
