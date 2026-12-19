// Sponsored placements from local businesses. One commercial spot per page; every
// card is labeled Sponsored. Keep entries factual: name, city, what the business
// itself lists, links. No medical or price claims in BorderPulse's voice; the
// business owns its own claims, and they are shown as the business's.
// Remove an entry (or set `until`) to end a placement.

// Cities a business can sponsor, and the crossing pages that show its card.
export const CITIES = [
  {
    id: 'juarez', name: 'Ciudad Juárez', from: { en: 'El Paso', es: 'El Paso' },
    // PDN, BOTA, Ysleta, Stanton DCL, El Paso (combined).
    ports: ['240202', '240201', '240104', '240204', '240221'],
    crossings: [
      ['el-paso-paso-del-norte-pdn', 'Paso del Norte (PDN)'],
      ['el-paso-bridge-of-the-americas-bota', 'Bridge of the Americas (BOTA)'],
      ['ysleta', 'Ysleta (Zaragoza)'],
      ['el-paso-stanton-dcl', 'Stanton DCL'],
    ],
    // Blog slugs of the city's medical trip guide, linked from its crossing and city pages.
    medicalGuide: { en: 'medical-trip-to-juarez-from-el-paso', es: 'viaje-medico-a-juarez-desde-el-paso' },
    // Blog slugs of the destination guides for each side of the crossing,
    // linked from its crossing and city pages. See docs/DESTINATION-GUIDES.md.
    tripGuides: {
      us: { en: 'day-trips-from-el-paso', es: 'paseos-de-un-dia-desde-el-paso' },
      mx: { en: 'day-trips-from-ciudad-juarez', es: 'paseos-de-un-dia-desde-ciudad-juarez' },
    },
  },
  {
    id: 'tijuana', name: 'Tijuana', from: { en: 'San Diego', es: 'San Diego' },
    ports: ['250401', '250601'],
    crossings: [['san-ysidro', 'San Ysidro'], ['otay-mesa', 'Otay Mesa']],
    // Blog slugs of the city's medical trip guide, linked from its crossing and city pages.
    medicalGuide: { en: 'medical-trip-to-tijuana-from-san-diego', es: 'viaje-medico-a-tijuana-desde-san-diego' },
    tripGuides: {
      us: { en: 'day-trips-from-san-diego', es: 'paseos-de-un-dia-desde-san-diego' },
      mx: { en: 'day-trips-from-tijuana', es: 'paseos-de-un-dia-desde-tijuana' },
    },
  },
  {
    id: 'algodones', name: 'Los Algodones', from: { en: 'Yuma', es: 'Yuma' },
    ports: ['250201'],
    crossings: [['andrade', 'Andrade']],
    // US side only: no official Mexican tourism page describes places in Los
    // Algodones, and the existing Algodones posts cover the town itself.
    tripGuides: {
      us: { en: 'day-trips-from-yuma', es: 'paseos-de-un-dia-desde-yuma' },
    },
  },
  {
    id: 'nogales', name: 'Nogales', from: { en: 'Nogales, Arizona', es: 'Nogales, Arizona' },
    ports: ['260401', '260402', '260403'],
    crossings: [
      ['nogales-deconcini', 'DeConcini'], ['nogales-mariposa', 'Mariposa'], ['nogales-morley-gate', 'Morley Gate'],
    ],
    tripGuides: {
      us: { en: 'day-trips-from-nogales-arizona', es: 'paseos-de-un-dia-desde-nogales-arizona' },
      // `place` overrides the link label where the city name alone is ambiguous.
      mx: {
        en: 'day-trips-from-nogales-sonora', es: 'paseos-de-un-dia-desde-nogales-sonora',
        place: { en: 'Nogales, Sonora', es: 'Nogales, Sonora' },
      },
    },
  },
  {
    id: 'progreso', name: 'Nuevo Progreso', from: { en: 'the Rio Grande Valley', es: 'el Valle del Río Grande' },
    ports: ['230901', '230902'],
    crossings: [
      ['progreso-progreso-international-bridge', 'Progreso International Bridge'],
      ['progreso-donna-international-bridge', 'Donna International Bridge'],
    ],
    // US side only: Tamaulipas is "Do not travel" (Level 4) in the State
    // Department advisory, so there is no Mexico-side guide. See DECISIONS.md.
    tripGuides: {
      us: { en: 'day-trips-from-the-rio-grande-valley', es: 'paseos-de-un-dia-desde-el-valle-del-rio-grande' },
    },
  },
];

// Corridors that have destination guides but no sponsor city page. Same shape
// as a CITIES entry, minus `crossings`, so TripGuideLinks can render them.
export const TRIP_GUIDE_CORRIDORS = [
  {
    id: 'eagle-pass', name: 'Piedras Negras', from: { en: 'Eagle Pass', es: 'Eagle Pass' },
    ports: ['230301', '230302'],
    tripGuides: {
      us: { en: 'day-trips-from-eagle-pass', es: 'paseos-de-un-dia-desde-eagle-pass' },
      mx: { en: 'day-trips-from-piedras-negras', es: 'paseos-de-un-dia-desde-piedras-negras' },
    },
  },
  {
    // Hidalgo, Pharr and Anzalduas share the Rio Grande Valley guide with Progreso.
    id: 'hidalgo', name: 'Reynosa', from: { en: 'the Rio Grande Valley', es: 'el Valle del Río Grande' },
    ports: ['230501', '230502', '230503'],
    tripGuides: {
      us: { en: 'day-trips-from-the-rio-grande-valley', es: 'paseos-de-un-dia-desde-el-valle-del-rio-grande' },
    },
  },
  {
    // Brownsville's bridges share the Rio Grande Valley guide (Tamaulipas is Level 4).
    id: 'brownsville', name: 'Matamoros', from: { en: 'the Rio Grande Valley', es: 'el Valle del Río Grande' },
    ports: ['535501', '535502', '535503', '535504'],
    tripGuides: {
      us: { en: 'day-trips-from-the-rio-grande-valley', es: 'paseos-de-un-dia-desde-el-valle-del-rio-grande' },
    },
  },
  {
    // Tecate shares the San Diego and Tijuana guides; the Tijuana guide covers Tecate itself.
    id: 'tecate', name: 'Tecate', from: { en: 'San Diego', es: 'San Diego' },
    ports: ['250501'],
    tripGuides: {
      us: { en: 'day-trips-from-san-diego', es: 'paseos-de-un-dia-desde-san-diego' },
      mx: {
        en: 'day-trips-from-tijuana', es: 'paseos-de-un-dia-desde-tijuana',
        place: { en: 'Tijuana', es: 'Tijuana' },
      },
    },
  },
  {
    id: 'calexico', name: 'Mexicali', from: { en: 'Calexico', es: 'Calexico' },
    ports: ['250301', '250302'],
    tripGuides: {
      us: { en: 'day-trips-from-calexico', es: 'paseos-de-un-dia-desde-calexico' },
      mx: { en: 'day-trips-from-mexicali', es: 'paseos-de-un-dia-desde-mexicali' },
    },
  },
  {
    // San Luis, Arizona shares the Yuma guide with Andrade. US side only: see Los Algodones.
    id: 'san-luis', name: 'San Luis Río Colorado', from: { en: 'Yuma', es: 'Yuma' },
    ports: ['260801', '260802'],
    tripGuides: {
      us: { en: 'day-trips-from-yuma', es: 'paseos-de-un-dia-desde-yuma' },
    },
  },
  {
    // Santa Teresa and Tornillo share the El Paso guide. The Juárez guide is not
    // linked here: the advisory limits each port's Mexican side differently.
    id: 'el-paso-outer', name: 'Ciudad Juárez', from: { en: 'El Paso', es: 'El Paso' },
    ports: ['240801', '240401'],
    tripGuides: {
      us: { en: 'day-trips-from-el-paso', es: 'paseos-de-un-dia-desde-el-paso' },
    },
  },
  {
    // US side only: Tamaulipas is Level 4. World Trade Bridge (230404) is commercial.
    id: 'laredo', name: 'Nuevo Laredo', from: { en: 'Laredo', es: 'Laredo' },
    ports: ['230401', '230402', '230403'],
    tripGuides: {
      us: { en: 'day-trips-from-laredo', es: 'paseos-de-un-dia-desde-laredo' },
    },
  },
  {
    id: 'del-rio', name: 'Ciudad Acuña', from: { en: 'Del Rio', es: 'Del Rio' },
    ports: ['230201'],
    tripGuides: {
      us: { en: 'day-trips-from-del-rio', es: 'paseos-de-un-dia-desde-del-rio' },
      mx: { en: 'day-trips-from-ciudad-acuna', es: 'paseos-de-un-dia-desde-ciudad-acuna' },
    },
  },  {
    // The Sonoyta guide covers Highway 8 to Puerto Peñasco, the route the advisory allows.
    id: 'lukeville', name: 'Sonoyta', from: { en: 'Lukeville', es: 'Lukeville' },
    ports: ['260201'],
    tripGuides: {
      us: { en: 'day-trips-from-lukeville', es: 'paseos-de-un-dia-desde-lukeville' },
      mx: { en: 'day-trips-from-sonoyta', es: 'paseos-de-un-dia-desde-sonoyta' },
    },
  },  {
    id: 'douglas', name: 'Agua Prieta', from: { en: 'Douglas', es: 'Douglas' },
    ports: ['260101'],
    tripGuides: {
      us: { en: 'day-trips-from-douglas', es: 'paseos-de-un-dia-desde-douglas' },
      mx: { en: 'day-trips-from-agua-prieta', es: 'paseos-de-un-dia-desde-agua-prieta' },
    },
  },
  {
    // US side only: the advisory does not name Naco, Sonora. The Douglas guide covers Bisbee from Naco.
    id: 'naco', name: 'Naco', from: { en: 'Douglas', es: 'Douglas' },
    ports: ['260301'],
    tripGuides: {
      us: { en: 'day-trips-from-douglas', es: 'paseos-de-un-dia-desde-douglas' },
    },
  },
  {
    // US side only: no official Mexican page with current detail on places in Ojinaga.
    id: 'presidio', name: 'Ojinaga', from: { en: 'Presidio', es: 'Presidio' },
    ports: ['240301'],
    tripGuides: {
      us: { en: 'day-trips-from-presidio', es: 'paseos-de-un-dia-desde-presidio' },
    },
  },
  {
    // US side only: no official Mexican page with current detail on places in Puerto Palomas.
    id: 'columbus', name: 'Puerto Palomas', from: { en: 'Columbus', es: 'Columbus' },
    ports: ['240601'],
    tripGuides: {
      us: { en: 'day-trips-from-columbus-new-mexico', es: 'paseos-de-un-dia-desde-columbus-nuevo-mexico' },
    },
  },
  {
    // Rio Grande City and Roma share one Starr County guide. US side only: Tamaulipas is Level 4.
    id: 'rio-grande-city', name: 'Camargo', from: { en: 'Rio Grande City and Roma', es: 'Rio Grande City y Roma' },
    ports: ['230701'],
    tripGuides: {
      us: { en: 'day-trips-from-rio-grande-city-and-roma', es: 'paseos-de-un-dia-desde-rio-grande-city-y-roma' },
    },
  },
  {
    id: 'roma', name: 'Ciudad Miguel Alemán', from: { en: 'Rio Grande City and Roma', es: 'Rio Grande City y Roma' },
    ports: ['231001'],
    tripGuides: {
      us: { en: 'day-trips-from-rio-grande-city-and-roma', es: 'paseos-de-un-dia-desde-rio-grande-city-y-roma' },
    },
  },
];

export const CATEGORIES = [
  { id: 'dental', en: 'Dentist', es: 'Dentista' },
  { id: 'pharmacy', en: 'Pharmacy', es: 'Farmacia' },
  { id: 'medical', en: 'Medical clinic', es: 'Clínica médica' },
  { id: 'food', en: 'Food', es: 'Comida' },
  { id: 'auto', en: 'Auto', es: 'Autos' },
  { id: 'beauty', en: 'Salon & beauty', es: 'Salón y belleza' },
];

// One Stripe Payment Link per open spot, each limited to one completed
// purchase. Stripe deactivates a link after its sale, so a spot cannot be sold
// twice; a second buyer sees "this spot was just taken". BorderPulse reviews
// each listing before adding it below, then removes that slot from this map.
export const LISTING_PRICE_USD = 99;
export const SLOT_CHECKOUT = {
  'juarez-pharmacy': 'https://buy.stripe.com/aFa28qagb7TH6PI22X9AA04',
  'juarez-medical': 'https://buy.stripe.com/00weVc73Zei50rk8rl9AA05',
  'juarez-food': 'https://buy.stripe.com/fZudR8agbde18XQ22X9AA06',
  'juarez-auto': 'https://buy.stripe.com/cNi14m4VR5Lz8XQePJ9AA07',
  'juarez-beauty': 'https://buy.stripe.com/6oUaEW8830rf5LEdLF9AA08',
  'tijuana-pharmacy': 'https://buy.stripe.com/6oUcN44VRgqd8XQ3719AA0a',
  'tijuana-medical': 'https://buy.stripe.com/6oUdR8coj6PD8XQcHB9AA0b',
  'tijuana-food': 'https://buy.stripe.com/eVqaEWagb8XL7TMePJ9AA0c',
  'tijuana-auto': 'https://buy.stripe.com/cNiaEWdsn5Lz3DwcHB9AA0d',
  'tijuana-beauty': 'https://buy.stripe.com/00w4gy0FB1vja1Uazt9AA0e',
  'algodones-dental': 'https://buy.stripe.com/6oU8wObkf6PD7TM5f99AA0f',
  'algodones-pharmacy': 'https://buy.stripe.com/14A6oGcojc9X1voePJ9AA0g',
  'algodones-medical': 'https://buy.stripe.com/dRmdR85ZVei5eiadLF9AA0h',
  'algodones-food': 'https://buy.stripe.com/eVqdR83RNb5Tca2fTN9AA0i',
  'algodones-auto': 'https://buy.stripe.com/6oU8wObkfc9Xde63719AA0j',
  'algodones-beauty': 'https://buy.stripe.com/fZueVc4VR6PDde6ePJ9AA0k',
  'nogales-dental': 'https://buy.stripe.com/cNi14mewr1vj0rkgXR9AA0l',
  'nogales-pharmacy': 'https://buy.stripe.com/14A28q3RN7THca25f99AA0m',
  'nogales-medical': 'https://buy.stripe.com/8x2bJ0gEz6PD5LE8rl9AA0n',
  'nogales-food': 'https://buy.stripe.com/6oU5kCgEz0rfca2ePJ9AA0o',
  'nogales-auto': 'https://buy.stripe.com/aFa7sKagbde1fme7nh9AA0p',
  'nogales-beauty': 'https://buy.stripe.com/5kQ5kCcoj8XL1vo8rl9AA0q',
  'progreso-dental': 'https://buy.stripe.com/dRmeVc9c7a1P4HAfTN9AA0r',
  'progreso-pharmacy': 'https://buy.stripe.com/7sY4gy9c7a1P5LE22X9AA0s',
  'progreso-medical': 'https://buy.stripe.com/dRm3cu3RN0rffme6jd9AA0t',
  'progreso-food': 'https://buy.stripe.com/4gMeVc4VR1vj0rkdLF9AA0u',
  'progreso-auto': 'https://buy.stripe.com/14A00i883gqdfmecHB9AA0v',
  'progreso-beauty': 'https://buy.stripe.com/4gM7sK73Za1P8XQ4b59AA0w',
};
export const checkoutFor = slot => SLOT_CHECKOUT[slot] || null;

export const SPONSORS = [
  {
    id: 'constandse-dental',
    name: 'Dr. J Constandse',
    city: 'juarez',
    category: 'dental',
    // What the clinic's own site lists, in its order. Shown as "listed by the clinic".
    services: {
      en: ['Dental implants', 'Veneers and smile design', 'Crowns', 'Full oral rehabilitation'],
      es: ['Implantes dentales', 'Carillas y diseño de sonrisa', 'Coronas', 'Rehabilitación oral completa'],
    },
    // Optional offer from the business, shown with its end date and hidden after it.
    // Only an offer the business itself confirmed. `cta` (optional, { en, es })
    // replaces the WhatsApp button label, e.g. with that confirmed offer.
    offer: {
      en: '25% off treatments through Nov 30, per the clinic.',
      es: '25% de descuento en tratamientos hasta el 30 de nov., según la clínica.',
      until: '2026-11-30',
    },
    url: 'https://constandse-dental.vercel.app/',
    // The card takes the clinic's own look (its site: black and white, tan accent,
    // Outfit 800, pill buttons) so it reads as the clinic's, not BorderPulse's.
    // Photo cropped from the clinic's own site; font self-hosted with its license.
    brand: {
      font: 'Outfit',
      ink: '#000000',
      paper: '#ffffff',
      accent: '#c9ae84',
      muted: '#2b2b2b',
      photo: '/sponsors/constandse-dental/dr-constandse.webp',
      photoAlt: { en: 'Dr. Juan Constandse', es: 'Dr. Juan Constandse' },
      // The clinic's own headline, shown as the clinic's words.
      headline: { en: 'Implants, veneers and oral rehabilitation.', es: 'Implantes, carillas y rehabilitación oral.' },
    },
    whatsapp: '19153007751',
    // Prefilled so the business sees where the patient came from.
    whatsappText: {
      en: 'Hi, I found your clinic on BorderPulse and would like to book an appointment.',
      es: 'Hola, encontré su consultorio en BorderPulse y quiero agendar una cita.',
    },
    guides: [
      'dentist-in-juarez-from-el-paso-new-mexico', 'dentista-en-juarez-desde-el-paso-nuevo-mexico',
      'medical-trip-to-juarez-from-el-paso', 'viaje-medico-a-juarez-desde-el-paso',
      'coming-back-from-juarez-to-el-paso', 'regresar-de-juarez-a-el-paso',
    ],
    since: '2026-11-10',
    until: null,
  },
  {
    // Free listing to start (owner's call, Dec 19, 2026): a new clinic that asked to be
    // featured and gave permission to use its name, photos and brand.
    id: 'harbor-dental',
    name: 'Harbor Dental Center',
    city: 'tijuana',
    category: 'dental',
    // What the clinic's own site lists, in its order. Shown as "listed by the clinic".
    services: {
      en: ['Dental implants', 'All-on-X', 'Veneers', 'Crowns'],
      es: ['Implantes dentales', 'All-on-X', 'Carillas', 'Coronas'],
    },
    url: 'https://www.harbordentalmx.com/',
    // The card takes the clinic's own look (its site: warm sand paper, charcoal ink,
    // slate-blue accent, Inter Tight 500, pill buttons). Team photo cropped from the
    // clinic's own site; font self-hosted with its license.
    brand: {
      font: 'Inter Tight',
      weight: 500,
      ink: '#282b30',
      paper: '#f4f1eb',
      accent: '#869cae',
      muted: '#4a4f57',
      banner: '/sponsors/harbor-dental/team.webp',
      bannerAlt: { en: 'The Harbor Dental Center team', es: 'El equipo de Harbor Dental Center' },
      // The clinic's own headline, shown as the clinic's words.
      headline: { en: 'A Safe Harbor for Your Smile.', es: 'Un puerto seguro para tu sonrisa.' },
    },
    whatsapp: '16197506521',
    // Prefilled so the business sees where the patient came from.
    whatsappText: {
      en: 'Hi, I found your clinic on BorderPulse and would like to book an appointment.',
      es: 'Hola, encontré su clínica en BorderPulse y quiero agendar una cita.',
    },
    // Never add a guide that already carries another dentist: one sponsor per
    // category per page (the prescription guides belong to the Juárez dentist).
    guides: ['medical-trip-to-tijuana-from-san-diego', 'viaje-medico-a-tijuana-desde-san-diego'],
    since: '2026-12-19',
    until: null,
  },
];

const active = (s, today) => (!s.since || s.since <= today) && (!s.until || today <= s.until);
const todayIso = () => new Date().toISOString().slice(0, 10);
const dayNumber = today => Math.floor(Date.parse(`${today}T00:00:00Z`) / 86400000);

export function sponsorFor(cityId, categoryId, today = todayIso()) {
  return activeSponsors(today).find(s => s.city === cityId && s.category === categoryId) || null;
}

export const cityForPort = portNumber => CITIES.find(c => c.ports.includes(String(portNumber))) || null;

// The city or guide-only corridor whose destination guides a crossing page links to.
export const tripGuideCityForPort = portNumber => {
  const city = cityForPort(portNumber);
  if (city && city.tripGuides) return city;
  return TRIP_GUIDE_CORRIDORS.find(c => c.ports.includes(String(portNumber))) || null;
};
export const cityById = id => CITIES.find(c => c.id === id) || null;
export const categoryById = id => CATEGORIES.find(c => c.id === id) || null;

export function activeSponsors(today = todayIso()) {
  return SPONSORS.filter(s => active(s, today));
}

// A city's crossing pages hold one spot. With several sponsors in a city, the
// spot rotates by calendar day (UTC), so each gets whole days, not split views.
export function sponsorForPort(portNumber, today = todayIso()) {
  const city = CITIES.find(c => c.ports.includes(String(portNumber)));
  if (!city) return null;
  const list = activeSponsors(today).filter(s => s.city === city.id);
  if (!list.length) return null;
  return list[dayNumber(today) % list.length];
}

export function sponsorForGuide(slug, today = todayIso()) {
  return activeSponsors(today).find(s => s.guides?.includes(slug)) || null;
}

// Guides read by people crossing at several cities. Instead of a single card,
// they show one compact block with each city's clinic under its own city label,
// so clinics in different cities read as options by location, not rivals.
// A guide here is never also in a sponsor's `guides` list.
export const CITY_SPLIT_GUIDES = {
  'bringing-prescription-medication-back-from-mexico': { category: 'dental', cities: ['tijuana', 'juarez'] },
  'traer-medicamentos-con-receta-de-mexico': { category: 'dental', cities: ['tijuana', 'juarez'] },
};

export function sponsorsByCityForGuide(slug, today = todayIso()) {
  const split = CITY_SPLIT_GUIDES[slug];
  if (!split) return [];
  return split.cities.map(id => sponsorFor(id, split.category, today)).filter(Boolean);
}

// Taken: a live sponsor holds it, or its checkout link is retired (sold, in review).
export function slotTaken(cityId, categoryId, today = todayIso()) {
  return activeSponsors(today).some(s => s.city === cityId && s.category === categoryId)
    || !checkoutFor(`${cityId}-${categoryId}`);
}

export function offerFor(sponsor, today = todayIso()) {
  const o = sponsor?.offer;
  return o && (!o.until || today <= o.until) ? o : null;
}

// Outbound link with UTM so the business can see BorderPulse in its own analytics.
export function sponsorUrl(sponsor, placement) {
  const u = new URL(sponsor.url);
  u.searchParams.set('utm_source', 'borderpulse');
  u.searchParams.set('utm_medium', 'sponsored');
  u.searchParams.set('utm_campaign', placement);
  return u.toString();
}

export function whatsappUrl(sponsor, language = 'en') {
  if (!sponsor.whatsapp) return null;
  const text = sponsor.whatsappText?.[language === 'es' ? 'es' : 'en'];
  return `https://wa.me/${sponsor.whatsapp}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
}
