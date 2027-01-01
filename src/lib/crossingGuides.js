// Guides written for one crossing, by crossing slug. The crossing page, the
// city page and their prerendered HTML all read this list, so the links a
// reader sees and the links a crawler sees are the same.
const PDN_BOTA = {
  en: ['paso-del-norte-vs-bridge-of-the-americas', 'Paso del Norte or Bridge of the Americas?'],
  es: ['paso-del-norte-vs-puente-de-las-americas', '¿Santa Fe o Puente de las Américas?'],
};
const JUAREZ_RETURN = {
  en: ['coming-back-from-juarez-to-el-paso', 'Coming back from Juárez to El Paso'],
  es: ['regresar-de-juarez-a-el-paso', 'Regresar de Juárez a El Paso'],
};
const SY_OTAY = {
  en: ['san-ysidro-vs-otay-mesa', 'San Ysidro or Otay Mesa?'],
  es: ['san-ysidro-vs-otay-cual-es-mas-rapida', '¿San Ysidro u Otay?'],
};
const NOGALES_PAIR = {
  en: ['nogales-deconcini-vs-mariposa', 'DeConcini or Mariposa?'],
  es: ['nogales-deconcini-vs-mariposa-cual-usar', '¿DeConcini o Mariposa?'],
};
const bestTime = (en, es, name) => ({
  en: [en, `Best time to cross ${name}`],
  es: [es, `Mejor hora para cruzar ${name}`],
});
// One guide per city covers several bridges; one object each so a city page lists it once.
const LAREDO_BEST_TIME = bestTime('best-time-to-cross-laredo', 'mejor-hora-para-cruzar-laredo', 'Laredo');
const BROWNSVILLE_BEST_TIME = bestTime('best-time-to-cross-brownsville', 'mejor-hora-para-cruzar-brownsville', 'Brownsville');
const EAGLE_PASS_BEST_TIME = bestTime('best-time-to-cross-eagle-pass', 'mejor-hora-para-cruzar-eagle-pass', 'Eagle Pass');
const QUIET_CROSSINGS = {
  en: ['quiet-border-crossings', 'Five quiet border crossings'],
  es: ['garitas-tranquilas-fila-corta', 'Cinco garitas tranquilas'],
};
const VALLE_SUNDAY = {
  en: ['valle-de-guadalupe-sunday-drive-back', 'Sunday drive back from Valle de Guadalupe'],
  es: ['regreso-valle-de-guadalupe-en-domingo', 'Regreso del Valle de Guadalupe en domingo'],
};
const TIJUANA_RETURN = {
  en: ['coming-back-from-tijuana-to-san-diego', 'Coming back from Tijuana to San Diego'],
  es: ['regresar-de-tijuana-a-san-diego', 'Regresar de Tijuana a San Diego'],
};
const REYNOSA_RETURN = {
  en: ['coming-back-from-reynosa-to-mcallen', 'Coming back from Reynosa to McAllen'],
  es: ['regresar-de-reynosa-a-mcallen', 'Regresar de Reynosa a McAllen'],
};
const ENSENADA_TRIP = {
  en: ['ensenada-from-san-diego', 'Ensenada from San Diego'],
  es: ['ensenada-desde-san-diego', 'Ensenada desde San Diego'],
};
const SAN_FELIPE_TRIP = {
  en: ['san-felipe-from-calexico', 'San Felipe from Calexico'],
  es: ['san-felipe-desde-calexico', 'San Felipe desde Calexico'],
};
const SONORA_TRIP = {
  en: ['san-carlos-and-hermosillo-from-nogales', 'San Carlos and Hermosillo from Nogales'],
  es: ['san-carlos-y-hermosillo-desde-nogales', 'San Carlos y Hermosillo desde Nogales'],
};
const CHIHUAHUA_TRIP = {
  en: ['chihuahua-city-from-el-paso', 'Chihuahua City from El Paso'],
  es: ['ciudad-chihuahua-desde-el-paso', 'Chihuahua capital desde El Paso'],
};
const MONTERREY_TRIP = {
  en: ['monterrey-from-laredo', 'Monterrey from Laredo'],
  es: ['monterrey-desde-laredo', 'Monterrey desde Laredo'],
};
const MATAMOROS_RETURN = {
  en: ['coming-back-from-matamoros-to-brownsville', 'Coming back from Matamoros to Brownsville'],
  es: ['regresar-de-matamoros-a-brownsville', 'Regresar de Matamoros a Brownsville'],
};
const MEXICALI_RETURN = {
  en: ['coming-back-from-mexicali-to-calexico', 'Coming back from Mexicali to Calexico'],
  es: ['regresar-de-mexicali-a-calexico', 'Regresar de Mexicali a Calexico'],
};
const NUEVO_LAREDO_RETURN = {
  en: ['coming-back-from-nuevo-laredo-to-laredo', 'Coming back from Nuevo Laredo to Laredo'],
  es: ['regresar-de-nuevo-laredo-a-laredo', 'Regresar de Nuevo Laredo a Laredo'],
};
const PIEDRAS_NEGRAS_RETURN = {
  en: ['coming-back-from-piedras-negras-to-eagle-pass', 'Coming back from Piedras Negras to Eagle Pass'],
  es: ['regresar-de-piedras-negras-a-eagle-pass', 'Regresar de Piedras Negras a Eagle Pass'],
};
const ACUNA_RETURN = {
  en: ['coming-back-from-acuna-to-del-rio', 'Coming back from Ciudad Acuña to Del Rio'],
  es: ['regresar-de-acuna-a-del-rio', 'Regresar de Ciudad Acuña a Del Rio'],
};
const NOGALES_RETURN = {
  en: ['coming-back-from-nogales-sonora-to-nogales-arizona', 'Coming back from Nogales, Sonora to Nogales, Arizona'],
  es: ['regresar-de-nogales-sonora-a-nogales-arizona', 'Regresar de Nogales, Sonora a Nogales, Arizona'],
};
const SAN_LUIS_RETURN = {
  en: ['coming-back-from-san-luis-rio-colorado-to-san-luis-arizona', 'Coming back from San Luis Río Colorado to San Luis, Arizona'],
  es: ['regresar-de-san-luis-rio-colorado-a-san-luis-arizona', 'Regresar de San Luis Río Colorado a San Luis, Arizona'],
};
const AGUA_PRIETA_RETURN = {
  en: ['coming-back-from-agua-prieta-to-douglas', 'Coming back from Agua Prieta to Douglas'],
  es: ['regresar-de-agua-prieta-a-douglas', 'Regresar de Agua Prieta a Douglas'],
};
const OJINAGA_RETURN = {
  en: ['coming-back-from-ojinaga-to-presidio', 'Coming back from Ojinaga to Presidio'],
  es: ['regresar-de-ojinaga-a-presidio', 'Regresar de Ojinaga a Presidio'],
};
const PENASCO_RETURN = {
  en: ['coming-back-from-puerto-penasco-through-lukeville', 'Coming back from Puerto Peñasco through Lukeville'],
  es: ['regresar-de-puerto-penasco-por-lukeville', 'Regresar de Puerto Peñasco por Lukeville'],
};
const TECATE_RETURN = {
  en: ['coming-back-from-tecate', 'Coming back from Tecate'],
  es: ['regresar-de-tecate', 'Regresar de Tecate'],
};
const PROGRESO_RETURN = {
  en: ['coming-back-from-nuevo-progreso-to-progreso', 'Coming back from Nuevo Progreso to Progreso'],
  es: ['regresar-de-nuevo-progreso-a-progreso', 'Regresar de Nuevo Progreso a Progreso'],
};
const STARR_RETURN = {
  en: ['coming-back-to-roma-and-rio-grande-city', 'Coming back to Roma and Rio Grande City'],
  es: ['regresar-a-roma-y-rio-grande-city', 'Regresar a Roma y Rio Grande City'],
};
const ROCKY_POINT_TRIP = {
  en: ['rocky-point-from-phoenix-and-tucson', 'Rocky Point from Phoenix and Tucson'],
  es: ['rocky-point-desde-phoenix-y-tucson', 'Rocky Point desde Phoenix y Tucson'],
};
export const CROSSING_GUIDES = {
  roma: [QUIET_CROSSINGS, STARR_RETURN],
  'rio-grande-city': [QUIET_CROSSINGS, STARR_RETURN],
  'presidio-presidio-port-of-entry': [QUIET_CROSSINGS, OJINAGA_RETURN],
  columbus: [QUIET_CROSSINGS],
  naco: [QUIET_CROSSINGS],
  'san-ysidro': [
    bestTime('best-time-to-cross-san-ysidro', 'mejor-hora-para-cruzar-san-ysidro', 'San Ysidro'),
    SY_OTAY,
    {
      en: ['san-ysidro-weekend-walk-or-drive', 'San Ysidro weekends: walk or drive back?'],
      es: ['san-ysidro-a-pie-o-en-auto-fin-de-semana', 'San Ysidro en fin de semana: ¿a pie o en auto?'],
    },
    TIJUANA_RETURN,
  ],
  'otay-mesa': [bestTime('best-time-to-cross-otay-mesa', 'mejor-hora-para-cruzar-otay-mesa', 'Otay Mesa'), SY_OTAY, TIJUANA_RETURN, VALLE_SUNDAY, ENSENADA_TRIP],
  tecate: [bestTime('best-time-to-cross-tecate', 'mejor-hora-para-cruzar-tecate', 'Tecate'), VALLE_SUNDAY, ENSENADA_TRIP, TECATE_RETURN],
  andrade: [
    {
      en: ['los-algodones-border-crossing-guide', 'Los Algodones crossing guide'],
      es: ['guia-cruce-fronterizo-los-algodones', 'Guía del cruce de Los Algodones'],
    },
    {
      en: ['best-time-to-cross-back-from-los-algodones', 'Best time to cross back from Los Algodones'],
      es: ['mejor-hora-para-regresar-de-los-algodones', 'Mejor hora para regresar de Los Algodones'],
    },
  ],
  'calexico-west': [bestTime('best-time-to-cross-calexico-west', 'mejor-hora-para-cruzar-calexico-west', 'Calexico West'), SAN_FELIPE_TRIP, MEXICALI_RETURN],
  'calexico-east': [bestTime('best-time-to-cross-calexico-east', 'mejor-hora-para-cruzar-calexico-east', 'Calexico East'), SAN_FELIPE_TRIP, MEXICALI_RETURN],
  'nogales-deconcini': [
    bestTime('best-time-to-cross-nogales-deconcini', 'mejor-hora-para-cruzar-nogales-deconcini', 'Nogales DeConcini'),
    NOGALES_PAIR,
    SONORA_TRIP,
    NOGALES_RETURN,
  ],
  'nogales-mariposa': [NOGALES_PAIR, SONORA_TRIP, NOGALES_RETURN],
  'nogales-morley-gate': [NOGALES_RETURN],
  'el-paso-paso-del-norte-pdn': [
    bestTime('best-time-to-cross-paso-del-norte', 'mejor-hora-para-cruzar-paso-del-norte', 'Paso del Norte'),
    PDN_BOTA, JUAREZ_RETURN,
    CHIHUAHUA_TRIP,
  ],
  'el-paso-bridge-of-the-americas-bota': [PDN_BOTA, JUAREZ_RETURN, CHIHUAHUA_TRIP],
  ysleta: [JUAREZ_RETURN],
  'hidalgo-pharr-hidalgo': [bestTime('best-time-to-cross-hidalgo', 'mejor-hora-para-cruzar-hidalgo', 'Hidalgo'), REYNOSA_RETURN],
  'hidalgo-pharr-pharr': [REYNOSA_RETURN],
  'hidalgo-pharr-anzalduas-international-bridge': [bestTime('best-time-to-cross-anzalduas', 'mejor-hora-para-cruzar-anzalduas', 'Anzalduas'), REYNOSA_RETURN],
  'santa-teresa-santa-teresa-port-of-entry': [bestTime('best-time-to-cross-santa-teresa', 'mejor-hora-para-cruzar-santa-teresa', 'Santa Teresa')],
  'brownsville-los-indios': [bestTime('best-time-to-cross-los-indios', 'mejor-hora-para-cruzar-los-indios', 'Los Indios')],
  'progreso-donna-international-bridge': [bestTime('best-time-to-cross-donna', 'mejor-hora-para-cruzar-donna', 'Donna'), PROGRESO_RETURN],
  'progreso-progreso-international-bridge': [bestTime('best-time-to-cross-progreso', 'mejor-hora-para-cruzar-progreso', 'Progreso'), PROGRESO_RETURN],
  'san-luis-san-luis-i': [bestTime('best-time-to-cross-san-luis', 'mejor-hora-para-cruzar-san-luis', 'San Luis'), SAN_LUIS_RETURN],
  'douglas-raul-hector-castro': [bestTime('best-time-to-cross-douglas', 'mejor-hora-para-cruzar-douglas', 'Douglas'), AGUA_PRIETA_RETURN],
  'lukeville': [bestTime('best-time-to-cross-lukeville', 'mejor-hora-para-cruzar-lukeville', 'Lukeville'), ROCKY_POINT_TRIP, PENASCO_RETURN],
  'marcelino-serna-tornillo': [bestTime('best-time-to-cross-tornillo', 'mejor-hora-para-cruzar-tornillo', 'Tornillo')],
  'laredo-bridge-ii': [LAREDO_BEST_TIME, MONTERREY_TRIP, NUEVO_LAREDO_RETURN],
  'laredo-colombia-solidarity': [LAREDO_BEST_TIME, MONTERREY_TRIP],
  'laredo-bridge-i': [LAREDO_BEST_TIME, MONTERREY_TRIP, NUEVO_LAREDO_RETURN],
  'eagle-pass-bridge-ii': [EAGLE_PASS_BEST_TIME, PIEDRAS_NEGRAS_RETURN],
  'eagle-pass-bridge-i': [EAGLE_PASS_BEST_TIME, PIEDRAS_NEGRAS_RETURN],
  'brownsville-veterans-international': [BROWNSVILLE_BEST_TIME, MATAMOROS_RETURN],
  'brownsville-gateway': [BROWNSVILLE_BEST_TIME, MATAMOROS_RETURN],
  'brownsville-b-and-m': [BROWNSVILLE_BEST_TIME, MATAMOROS_RETURN],
  'del-rio': [bestTime('best-time-to-cross-del-rio', 'mejor-hora-para-cruzar-del-rio', 'Del Rio'), ACUNA_RETURN],
};

export const guideLinks = (guides, l) => guides.map(guide => ({ guide: guide[l][0], to: `/blog/${guide[l][0]}/`, title: guide[l][1] }));

// Every guide written for a city's crossings, once each, for the city page.
export function cityGuideLinks(city, lang = 'en') {
  const guides = new Set((city?.crossings || []).flatMap(([slug]) => CROSSING_GUIDES[slug] || []));
  return guideLinks([...guides], lang === 'es' ? 'es' : 'en');
}
