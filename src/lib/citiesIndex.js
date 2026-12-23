// The page that lists every border city with a report (/cities/ and /ciudades/).
// The prerendered HTML and the React page both read from here, so a crawler and
// a reader get the same cities in the same order.
import { cityReportRows, reportCityById } from './cityReports.js';
import { REPORT_CITY_LINKS } from './reportCityLinks.js';

export const CITIES_PATHS = { en: '/cities/', es: '/ciudades/' };

export const CITIES_META = {
  en: {
    title: 'Border wait times by city | BorderPulse',
    desc: 'Pick a border city from Tijuana to Matamoros and see the CBP-reported wait at each of its crossings into the U.S.',
    h1: 'Border wait times by city',
    intro: 'Pick the city you are crossing from. Cities run west to east.',
  },
  es: {
    title: 'Garitas y puentes por ciudad | BorderPulse',
    desc: 'Elige una ciudad fronteriza, de Tijuana a Matamoros, y mira la espera que CBP reporta en cada cruce hacia Estados Unidos.',
    h1: 'Garitas y puentes por ciudad',
    intro: 'Elige la ciudad desde donde cruzas. Van de oeste a este.',
  },
};

// Every report city, west to east (the order of the footer list), with the
// standard car wait CBP reports at each crossing. Where that lane has no report
// (Morley Gate is on foot, Stanton is SENTRI), the first lane that has one is
// shown with its name. A crossing without any says so; nothing is filled in.
export function citiesIndexRows(crossings = [], lang = 'en') {
  const es = lang === 'es';
  return REPORT_CITY_LINKS.map(({ id }) => {
    const city = reportCityById(id);
    return {
      id,
      name: city.name,
      from: city.from[es ? 'es' : 'en'],
      href: `/${es ? 'ciudad' : 'city'}/${id}/`,
      crossings: cityReportRows(city, crossings, lang).map((row) => {
        const lane = row.lanes.find((item) => item.key === 'passenger_standard') || row.lanes[0];
        return {
          slug: row.slug,
          label: row.label,
          closed: row.closed,
          wait: lane?.wait ?? null,
          lane: lane && lane.key !== 'passenger_standard' ? lane[es ? 'es' : 'en'] : null,
        };
      }),
    };
  });
}
