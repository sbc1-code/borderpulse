// Kept in its own small module so the crossing page FAQ (crossingFaq.js) can
// name the same crossings the same way as the Spanish city report without
// loading cityReports.js. cityReports.js re-exports crossingName.

// What people on the Mexican side call each crossing, for the Spanish pages:
// `full` keeps the U.S. name beside the local one so either reader finds it,
// `short` is the name used in titles. Checked against N+, Posta, El Imparcial
// and the Fideicomiso de Puentes Fronterizos de Chihuahua (2026-12-03).
// Crossings without an entry keep their English label.
const ES_NAMES = {
  'el-paso-paso-del-norte-pdn': { full: 'Santa Fe (Paso del Norte)', short: 'Santa Fe' },
  'el-paso-bridge-of-the-americas-bota': { full: 'Puente Libre (Córdova de las Américas)', short: 'Libre' },
  ysleta: { full: 'Zaragoza (Ysleta)', short: 'Zaragoza' },
  'el-paso-stanton-dcl': { full: 'Lerdo (Stanton, Línea Exprés)', short: 'Lerdo' },
  'otay-mesa': { full: 'Otay Mesa', short: 'Otay' },
  'nogales-deconcini': { full: 'Dennis DeConcini', short: 'DeConcini' },
  'progreso-progreso-international-bridge': { full: 'Puente Nuevo Progreso', short: 'Progreso' },
  'progreso-donna-international-bridge': { full: 'Puente Donna-Río Bravo', short: 'Donna' },
  'calexico-west': { full: 'Mexicali Centro (Calexico West)', short: 'Centro' },
  'calexico-east': { full: 'Nuevo Mexicali (Calexico East)', short: 'Nuevo Mexicali' },
  'eagle-pass-bridge-i': { full: 'Puente 1 (Eagle Pass I)', short: 'Puente 1' },
  'eagle-pass-bridge-ii': { full: 'Puente 2 (Eagle Pass II)', short: 'Puente 2' },
  'laredo-bridge-i': { full: 'Puente 1 (Puerta de las Américas)', short: 'Puente 1' },
  'laredo-bridge-ii': { full: 'Puente 2 (Juárez-Lincoln)', short: 'Puente 2' },
  'laredo-colombia-solidarity': { full: 'Puente Colombia (Solidaridad)', short: 'Colombia' },
  'hidalgo-pharr-hidalgo': { full: 'Hidalgo (Puente Benito Juárez)', short: 'Hidalgo' },
  'hidalgo-pharr-pharr': { full: 'Pharr (Nuevo Amanecer)', short: 'Pharr' },
  'hidalgo-pharr-anzalduas-international-bridge': { full: 'Anzaldúas', short: 'Anzaldúas' },
  'brownsville-gateway': { full: 'Puente Nuevo (Gateway)', short: 'Puente Nuevo' },
  'brownsville-b-and-m': { full: 'Puente Viejo (B&M)', short: 'Puente Viejo' },
  'brownsville-veterans-international': { full: 'Los Tomates (Veterans)', short: 'Los Tomates' },
};

// The crossing's name on a page in `lang`: the local Spanish name on Spanish
// pages where one is known, the English label otherwise.
export function crossingName(slug, label, lang = 'en', form = 'full') {
  if (lang !== 'es') return label;
  return ES_NAMES[slug]?.[form] || label;
}
