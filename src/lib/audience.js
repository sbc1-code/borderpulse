// Audience figures shown to businesses that might sponsor a spot: the advertise
// page (/feature-your-business/, /anunciate/) and the one-page media kit
// (/media-kit/, /kit-de-medios/) read this one file, so the two never disagree.
//
// Every figure is copied from a report, with its date range. Never round up,
// never project, never add a figure that a report does not show. When you
// refresh them, change every number and every date in the same commit.
//
// Read 2026-12-04:
// - Google Search Console, borderpulse.com domain property, last 28 days
//   (Nov 5 to Dec 2, 2026): 1,680 clicks, 114K impressions, average position
//   8.3. Device: mobile 1,543 clicks, desktop 127, tablet 7 (92% mobile).
// - Umami, last 30 days to Dec 4, 2026: 3,740 visitors, 4,200 visits, 6,760
//   page views. Visitors by country: United States 81%, Mexico 11%.

export const AUDIENCE_READ = '2026-12-04';

export const AUDIENCE = {
  en: {
    title: 'Who sees it',
    stats: [
      { value: '3,740', label: 'visitors in the last 30 days' },
      { value: '6,760', label: 'page views in the last 30 days' },
      { value: '114K', label: 'Google search impressions in 28 days' },
      { value: '92%', label: 'of search clicks come from phones' },
    ],
    split: 'Visitors by country: 81% United States, 11% Mexico.',
    note: 'Site-wide totals, not one city. Search figures: Google Search Console, Nov 5 to Dec 2, 2026. Visitor figures: Umami analytics, 30 days to Dec 4, 2026.',
  },
  es: {
    title: 'Quién lo ve',
    stats: [
      { value: '3,740', label: 'visitantes en los últimos 30 días' },
      { value: '6,760', label: 'páginas vistas en los últimos 30 días' },
      { value: '114 mil', label: 'impresiones en búsquedas de Google en 28 días' },
      { value: '92%', label: 'de los clics desde Google vienen de un celular' },
    ],
    split: 'Visitantes por país: 81% Estados Unidos, 11% México.',
    note: 'Totales de todo el sitio, no de una ciudad. Búsquedas: Google Search Console, del 5 de nov. al 2 de dic. de 2026. Visitantes: analítica de Umami, 30 días hasta el 4 de dic. de 2026.',
  },
};

// What a listing includes and the rules it follows. The advertise page and the
// media kit both read these, so a change lands in both.
export const OFFER = {
  en: {
    get: [
      'A card labeled Sponsored on your city’s crossing pages, never above the wait times, and on your city’s page.',
      'Buttons to your WhatsApp and your website. WhatsApp opens with a message saying the customer found you on Border Pulse.',
      'One business per category per city. While your listing renews, no other business in your category gets your city’s spot.',
      'When your city has sponsors in other categories, they take turns on its crossing pages by day.',
      'A monthly count of clicks on your card, and visits tagged from Border Pulse.',
    ],
    rules: [
      'Every listing is labeled Sponsored, and its links are marked as sponsored.',
      'Nothing paid sits above the wait times. On a crossing page your card is the only card, and the page carries at most one network ad, further down. Your city’s page lists one card per category and no network ad.',
      'Sponsors never change wait times or the order of crossings.',
      'Your card shows facts you give us: name, city, the services you list, links. Border Pulse does not rate or recommend businesses.',
    ],
  },
  es: {
    get: [
      'Una tarjeta marcada como Patrocinado en las páginas de los cruces de tu ciudad, nunca arriba de los tiempos de espera, y en la página de tu ciudad.',
      'Botones a tu WhatsApp y a tu sitio. WhatsApp se abre con un mensaje que dice que el cliente te encontró en Border Pulse.',
      'Un negocio por categoría en cada ciudad. Mientras renueves, ningún otro negocio de tu categoría ocupa el espacio de tu ciudad.',
      'Si tu ciudad tiene patrocinadores de otras categorías, se turnan por día en sus páginas de cruces.',
      'Un conteo mensual de clics en tu tarjeta y de visitas que llegan desde Border Pulse.',
    ],
    rules: [
      'Todo anuncio dice Patrocinado y sus enlaces están marcados como patrocinados.',
      'Ningún espacio pagado va arriba de los tiempos de espera. En la página de un cruce tu tarjeta es la única, y la página lleva como máximo un anuncio de una red publicitaria, más abajo. La página de tu ciudad muestra una tarjeta por categoría y ningún anuncio de red publicitaria.',
      'Los patrocinadores nunca cambian los tiempos de espera ni el orden de los cruces.',
      'Tu tarjeta muestra los datos que nos das: nombre, ciudad, los servicios que anuncias y tus enlaces. Border Pulse no califica ni recomienda negocios.',
    ],
  },
};

export const SPONSOR_EMAIL = 'hello@borderpulse.com';

export const MEDIA_KIT_PATHS = { en: '/media-kit/', es: '/kit-de-medios/' };
export const ADVERTISE_PATHS = { en: '/feature-your-business/', es: '/anunciate/' };
