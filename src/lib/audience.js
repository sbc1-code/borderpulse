// Audience figures shown to businesses that might sponsor a spot: the advertise
// page (/feature-your-business/, /anunciate/) and the one-page media kit
// (/media-kit/, /kit-de-medios/) read this one file, so the two never disagree.
//
// Every figure is copied from a report, with its date range. Never round up,
// never project, never add a figure that a report does not show. When you
// refresh them, change every number and every date in the same commit.
//
export const AUDIENCE_READ = '2026-12-17';

// Umami, hostname = borderpulse.com, Nov 17 to Dec 16, 2026. Compare with
// Oct 18 to Nov 16 (2,339 visitors, 4,119 views). Use the country report's
// counts, since the overview percentages cover only the top countries.
const traffic = {
  visitors: '4,455', views: '9,689', visitorGrowth: '90%', viewGrowth: '135%',
  us: '3,405', mexico: '456',
};
// Search Console, borderpulse.com domain, Web, Nov 18 to Dec 15, 2026.
// 1,764 clicks across all devices (1,626 mobile, 128 desktop, 10 tablet).
const search = { impressions: '134,309', mobileShare: '92%' };

export const AUDIENCE = {
  en: {
    title: 'Sitewide audience',
    stats: [
      { value: traffic.visitors, label: 'visitors in 30 days' },
      { value: traffic.views, label: 'page views in 30 days' },
      { value: search.impressions, label: 'Google Search impressions in 28 days' },
      { value: search.mobileShare, label: 'of Google Search clicks came from phones' },
    ],
    growth: `Compared with the previous 30 days, visitors rose ${traffic.visitorGrowth} and page views rose ${traffic.viewGrowth}.`,
    split: `BorderPulse had ${traffic.us} visitors from the U.S. and ${traffic.mexico} from Mexico.`,
    note: 'Umami measured site traffic from Nov 17 to Dec 16, 2026. Google Search Console covers Nov 18 to Dec 15, 2026. Traffic varies by crossing.',
  },
  es: {
    title: 'Audiencia de todo el sitio',
    stats: [
      { value: traffic.visitors, label: 'visitantes en 30 días' },
      { value: traffic.views, label: 'páginas vistas en 30 días' },
      { value: search.impressions, label: 'impresiones en búsquedas de Google en 28 días' },
      { value: search.mobileShare, label: 'de los clics desde Google vinieron de un celular' },
    ],
    growth: `En comparación con los 30 días anteriores, el número de visitantes creció ${traffic.visitorGrowth} y las páginas vistas aumentaron ${traffic.viewGrowth}.`,
    split: `BorderPulse recibió ${traffic.us} visitantes de Estados Unidos y ${traffic.mexico} de México.`,
    note: 'Umami midió el tráfico del sitio del 17 de noviembre al 16 de diciembre de 2026. Los datos de Google Search Console abarcan del 18 de noviembre al 15 de diciembre de 2026. El tráfico varía según el cruce.',
  },
};

// What a listing includes and the rules it follows. The advertise page and the
// media kit both read these, so a change lands in both.
export const OFFER = {
  en: {
    get: [
      'A card labeled Sponsored on your city’s crossing pages, never above the wait times, and on your city’s page.',
      'Buttons to your WhatsApp and your website. WhatsApp opens with a message saying the customer found you on BorderPulse.',
      'One business per category per city. While your listing renews, no other business in your category gets your city’s spot.',
      'When your city has sponsors in other categories, they take turns on its crossing pages by day.',
      'A monthly count of clicks on your card, and visits tagged from BorderPulse.',
    ],
    rules: [
      'Every listing is labeled Sponsored, and its links are marked as sponsored.',
      'Each crossing page shows at most one sponsor card below the wait times. Your city’s page lists one business per category.',
      'Sponsors never change wait times or the order of crossings.',
      'Your card shows facts you give us: name, city, the services you list, links. BorderPulse does not rate or recommend businesses.',
    ],
  },
  es: {
    get: [
      'Una tarjeta marcada como Patrocinado en las páginas de los cruces de tu ciudad, nunca arriba de los tiempos de espera, y en la página de tu ciudad.',
      'Botones a tu WhatsApp y a tu sitio. WhatsApp se abre con un mensaje que dice que el cliente te encontró en BorderPulse.',
      'Un negocio por categoría en cada ciudad. Mientras renueves, ningún otro negocio de tu categoría ocupa el espacio de tu ciudad.',
      'Si tu ciudad tiene patrocinadores de otras categorías, se turnan por día en sus páginas de cruces.',
      'Un conteo mensual de clics en tu tarjeta y de visitas que llegan desde BorderPulse.',
    ],
    rules: [
      'Todo anuncio dice Patrocinado y sus enlaces están marcados como patrocinados.',
      'Cada página de cruce muestra como máximo una tarjeta patrocinada debajo de los tiempos de espera. La página de tu ciudad muestra un negocio por categoría.',
      'Los patrocinadores nunca cambian los tiempos de espera ni el orden de los cruces.',
      'Tu tarjeta muestra los datos que nos das: nombre, ciudad, los servicios que anuncias y tus enlaces. BorderPulse no califica ni recomienda negocios.',
    ],
  },
};

export const SPONSOR_EMAIL = 'hello@borderpulse.com';

export const MEDIA_KIT_PATHS = { en: '/media-kit/', es: '/kit-de-medios/' };
export const ADVERTISE_PATHS = { en: '/feature-your-business/', es: '/anunciate/' };
