// About page text, shared by the React page and the HTML the prerender writes,
// so a crawler, an ad reviewer and a reader see the same words. Describe what
// runs today (CLAUDE.md): no promises, no personal-brand framing.

export const ABOUT_CONTACT = {
  email: 'hello@borderpulse.com',
  operator: 'DIGITO',
  address: '5708 Hollister Ave Suite A PMB 1042, Goleta, CA 93117, USA',
  addressEs: '5708 Hollister Ave Suite A PMB 1042, Goleta, CA 93117, EE. UU.',
};

export const ABOUT_CONTENT = {
  en: {
    h1: 'About BorderPulse',
    intro: 'BorderPulse shows how long the line is at each U.S.-Mexico land border crossing into the United States, by lane, in English and Spanish. It is free to use and needs no account.',
    sections: [
      {
        id: 'what',
        heading: 'What BorderPulse does',
        paragraphs: [
          'Every crossing has its own page with the current wait for cars, Ready Lane, SENTRI and pedestrians, the time CBP reported it, how that compares with a usual day, and the lightest hours from the last 30 days. City reports put every crossing from one city on a single page, and guides cover documents, lanes, medical and dental trips, cameras and day trips.',
          'It is built for people who cross for work, school, family, shopping and health care, often checking from a phone in the car line.',
        ],
      },
      {
        id: 'data',
        heading: 'Where the waits come from',
        paragraphs: [
          'Wait times come from the public Border Wait Times feed of U.S. Customs and Border Protection (CBP). BorderPulse shows them as CBP reports them, with CBP’s own report time, and does not change them. Forecasts, usual-day comparisons and best-time pages are estimates built from past CBP reports and are labeled as estimates. CBP publishes waits into the United States only, so there are no official southbound waits to show.',
          'BorderPulse is not affiliated with CBP or any government agency.',
        ],
      },
      {
        id: 'who',
        heading: 'Who runs it',
        paragraphs: [
          'BorderPulse is an independent project run by DIGITO, an independent studio in California. The guides are researched with AI tools and checked against the official sources they link; the disclosures page explains how each kind of page is made.',
        ],
      },
      {
        id: 'funding',
        heading: 'How it is paid for',
        paragraphs: [
          'BorderPulse is supported by ads and by sponsored listings from local businesses. Ads and sponsor cards never sit above the wait times, every one is labeled, and neither changes a wait, a forecast or the order of crossings.',
        ],
      },
      {
        id: 'contact',
        heading: 'Contact',
        paragraphs: [
          'Email hello@borderpulse.com for corrections, questions, privacy requests, accessibility problems or advertising. Letters can go to DIGITO, 5708 Hollister Ave Suite A PMB 1042, Goleta, CA 93117, USA.',
        ],
      },
    ],
    links: [
      { href: '/methodology/', label: 'Methodology' },
      { href: '/disclosures/', label: 'Ads, sponsors and AI disclosure' },
      { href: '/privacy/', label: 'Privacy' },
      { href: '/terms/', label: 'Terms of use' },
      { href: '/feature-your-business/', label: 'Feature your business' },
    ],
  },
  es: {
    h1: 'Acerca de BorderPulse',
    intro: 'BorderPulse muestra cuánto dura la línea en cada cruce fronterizo terrestre entre México y Estados Unidos hacia EE. UU., por carril, en español e inglés. Es gratis y no necesita cuenta.',
    sections: [
      {
        id: 'what',
        heading: 'Qué hace BorderPulse',
        paragraphs: [
          'Cada cruce tiene su página con la espera actual para autos, Ready Lane, SENTRI y peatones, la hora en que CBP la reportó, cómo se compara con un día normal y las horas más ligeras de los últimos 30 días. Los reportes por ciudad juntan todos los cruces de una ciudad en una sola página, y las guías cubren documentos, carriles, viajes médicos y dentales, cámaras y paseos de un día.',
          'Está hecho para quienes cruzan por trabajo, escuela, familia, compras y salud, muchas veces revisando desde el celular en la línea.',
        ],
      },
      {
        id: 'data',
        heading: 'De dónde viene la línea',
        paragraphs: [
          'Los tiempos de espera vienen del feed público de tiempos de espera de Aduanas y Protección Fronteriza de EE. UU. (CBP). BorderPulse los muestra tal como CBP los reporta, con la hora del reporte de CBP, y no los cambia. Los pronósticos, las comparaciones con un día normal y las páginas de mejor hora son estimaciones hechas con reportes pasados de CBP y se marcan como estimaciones. CBP publica solo las esperas para entrar a EE. UU., así que no hay esperas oficiales hacia México que mostrar.',
          'BorderPulse no está afiliado a CBP ni a ninguna agencia de gobierno.',
        ],
      },
      {
        id: 'who',
        heading: 'Quién lo opera',
        paragraphs: [
          'BorderPulse es un proyecto independiente que opera DIGITO, un estudio independiente en California. Las guías se investigan con herramientas de IA y se revisan contra las fuentes oficiales que enlazan; la página de avisos explica cómo se hace cada tipo de página.',
        ],
      },
      {
        id: 'funding',
        heading: 'Cómo se paga',
        paragraphs: [
          'BorderPulse se sostiene con publicidad y con anuncios patrocinados de negocios locales. La publicidad y las tarjetas de patrocinadores nunca van arriba de los tiempos de espera, todas están marcadas y ninguna cambia una espera, un pronóstico ni el orden de los cruces.',
        ],
      },
      {
        id: 'contact',
        heading: 'Contacto',
        paragraphs: [
          'Escribe a hello@borderpulse.com para correcciones, preguntas, solicitudes de privacidad, problemas de accesibilidad o publicidad. Las cartas pueden enviarse a DIGITO, 5708 Hollister Ave Suite A PMB 1042, Goleta, CA 93117, EE. UU.',
        ],
      },
    ],
    links: [
      { href: '/metodologia/', label: 'Metodología' },
      { href: '/avisos/', label: 'Avisos de publicidad, patrocinios e IA' },
      { href: '/privacidad/', label: 'Privacidad' },
      { href: '/terminos/', label: 'Términos de uso' },
      { href: '/anunciate/', label: 'Anuncia tu negocio' },
    ],
  },
};

export function aboutContent(lang = 'en') {
  return ABOUT_CONTENT[lang === 'es' ? 'es' : 'en'];
}
