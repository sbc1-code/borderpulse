import { cityReportName, reportCityForSlug } from './reportCities.js';
import { cityForPort, tripGuideCityForPort } from './sponsors.js';
import { hasPedestrianLane } from './crossingAvailability.js';
import { SOUTHBOUND_GUIDE } from './southboundGuides.js';
import { bridgeCameraGuide } from './cityShortcuts.js';
import { CROSSING_GUIDES, guideLinks } from './crossingGuides.js';

const RX_GUIDE = {
  en: 'bringing-prescription-medication-back-from-mexico',
  es: 'traer-medicamentos-con-receta-de-mexico',
};

// The "Plan around the wait" rows of a crossing page, in reading order.
// `guide` is set on links to a guide, for the guide-open event.
export function planLinks(crossing, slug, lang = 'en') {
  const es = lang === 'es';
  const l = es ? 'es' : 'en';
  const port = String(crossing.port_number);
  const city = reportCityForSlug(slug);
  const sponsorCity = cityForPort(port);
  const trip = tripGuideCityForPort(port);
  const out = [];
  const toGuide = (guide, title, sub) => out.push({ guide, to: `/blog/${guide}/`, title, sub });
  if (city) {
    out.push({
      to: `/${es ? 'ciudad' : 'city'}/${city.id}/`,
      title: cityReportName(city, l),
      sub: es ? 'Todos los cruces, cada carril' : 'Every crossing, every lane',
    });
  }
  const cameras = bridgeCameraGuide(city?.id, l);
  if (cameras) {
    out.push({
      guide: cameras.href.split('/')[2], to: cameras.href, title: cameras.label,
      sub: es ? 'Dónde ver cada cruce antes de salir' : 'Where to see each crossing before you leave',
    });
  }
  for (const guide of guideLinks(CROSSING_GUIDES[slug] || [], l)) {
    out.push({ ...guide, sub: es ? 'Guía de cruce' : 'Crossing guide' });
  }
  if (hasPedestrianLane(crossing) && port !== '240801') {
    out.push({
      to: `/walk-or-drive/${slug}/`,
      title: es ? '¿A pie o en auto?' : 'Walk or drive?',
      sub: es ? 'La fila de autos frente a la fila a pie' : 'Car line against the line on foot',
    });
  }
  if (sponsorCity?.medicalGuide) {
    toGuide(sponsorCity.medicalGuide[l],
      es ? `Dentista, farmacia o médico en ${sponsorCity.name}` : `Dentist, pharmacy or doctor in ${sponsorCity.name}`,
      es ? 'Guía de cruce' : 'Crossing guide');
  }
  if (SOUTHBOUND_GUIDE[port]) {
    toGuide(SOUTHBOUND_GUIDE[port][l],
      es ? 'Fila para salir a México' : 'Southbound line into Mexico',
      es ? 'Cámaras de la ciudad y la última vuelta' : "The city's cameras and the last U-turn");
  }
  toGuide(RX_GUIDE[l],
    es ? 'Traer medicamentos de regreso' : 'Bringing medication back',
    es ? 'Lo que permite CBP, con fuentes' : 'What CBP allows, with sources');
  if (trip?.tripGuides?.us) {
    toGuide(trip.tripGuides.us[l],
      es ? `Paseos de un día desde ${trip.from.es}` : `Day trips from ${trip.from.en}`,
      es ? 'A menos de dos horas del cruce' : 'Within two hours of the crossing');
  }
  if (trip?.tripGuides?.mx) {
    const place = trip.tripGuides.mx.place ? trip.tripGuides.mx.place[l] : trip.name;
    toGuide(trip.tripGuides.mx[l],
      es ? `Paseos de un día desde ${place}` : `Day trips from ${place}`,
      es ? 'Empieza con la alerta de viaje de EE. UU.' : 'Opens with the U.S. travel advisory');
  }
  return out;
}
