// Terms of use, disclosures and accessibility: the text for both the React
// pages and the HTML the prerender writes, so a crawler and a reader see the
// same words. Each page has an English and a Spanish twin with the same
// section ids, which scripts/test-legal-pages.mjs checks.
//
// Write what the site does today. No promises about the future (see
// CLAUDE.md), no compliance or certification claims. A lawyer has not
// reviewed this text yet.

export const LEGAL_CONTACT = 'hello@borderpulse.com';

// Who runs the site, for the privacy notice (data controller; "responsable"
// under Mexico's data law), the terms, the disclosures and the footer. Plain
// text, no outbound link: this names the operator for legal reasons and is not
// the cross-promotion that DECISIONS.md 2026-08-16 removed. No entity type is
// stated until the owner confirms one.
export const OPERATOR = {
  name: 'DIGITO',
  address: '5708 Hollister Ave Suite A PMB 1042, Goleta, CA 93117, USA',
  addressEs: '5708 Hollister Ave Suite A PMB 1042, Goleta, CA 93117, EE. UU.',
};

export const LEGAL_UPDATED = {
  en: 'Updated: December 28, 2026.',
  es: 'Actualizado: 28 de diciembre de 2026.',
};

const terms = {
  paths: { en: '/terms/', es: '/terminos/' },
  en: {
    title: 'Terms of use | BorderPulse',
    description: 'The terms for using BorderPulse: wait times are CBP reports shown as received, forecasts are estimates, guides are information, not advice.',
    h1: 'Terms of use',
    intro: 'These terms apply when you use borderpulse.com, its widgets and its public data files. BorderPulse is run by DIGITO, and in these terms "BorderPulse" means the site and DIGITO as its operator. By using the site you agree to them. If you do not agree, please do not use the site.',
    sections: [
      {
        id: 'wait-times',
        heading: 'Wait times are CBP reports, not guarantees',
        paragraphs: [
          'Wait times come from the public feed of U.S. Customs and Border Protection (CBP). BorderPulse shows what CBP reports and the time CBP gave for each report. CBP reports can be late, missing or wrong, and the wait you find at the bridge can be very different.',
          'BorderPulse does not guarantee that any wait, lane status, hour of operation or other information on the site is accurate, complete or current. Do not rely on it alone when timing matters, such as a medical appointment, a flight, a work shift or a school start. Leave extra time.',
        ],
      },
      {
        id: 'estimates',
        heading: 'Forecasts and patterns are estimates',
        paragraphs: [
          'Next-hour calls, usual-day comparisons, best-time pages and 30-day patterns are estimates built from past CBP reports. They describe what happened before, and they can be wrong about what happens next.',
        ],
      },
      {
        id: 'guides',
        heading: 'Guides are general information',
        paragraphs: [
          'Guides, city reports and other articles are general information for planning a trip. They are not legal, immigration, customs, tax or medical advice. Rules for documents, goods and medicine are set by government agencies and can change. Check the official source linked in each guide before you travel.',
          'Travel guides link to U.S. State Department travel advisories. BorderPulse does not assess or certify the safety of any place, route or business. Check travel.state.gov before you go.',
        ],
        links: [{ href: 'https://travel.state.gov/', label: 'travel.state.gov' }],
      },
      {
        id: 'medical',
        heading: 'Medical, dental and pharmacy pages',
        paragraphs: [
          'Pages about dental, medical and pharmacy visits in Mexico are travel information. They are not medical advice and do not replace a licensed professional. BorderPulse does not examine, rate, recommend or vouch for any clinic, doctor, dentist or pharmacy.',
          'Clinics and pharmacies are independent businesses. Any care, price, payment or result is between you and the provider. Check a provider’s professional license (for example in Mexico’s national professional registry) and talk with your own doctor before treatment.',
        ],
      },
      {
        id: 'sponsors-and-ads',
        heading: 'Sponsored listings and links',
        paragraphs: [
          'Local businesses pay for listings labeled Sponsored. BorderPulse does not evaluate or recommend those businesses. The disclosures page explains how listings work.',
          'The site links to and embeds other services, such as government sites, public cameras, maps and sponsor websites. BorderPulse does not control them and is not responsible for their content, availability or practices.',
        ],
      },
      {
        id: 'widget-and-data',
        heading: 'Widget and public data files',
        paragraphs: [
          'The wait-time widget is free to use on any site, commercial or not. Keep the "by BorderPulse" link visible under it, and do not change the waits it shows.',
          'The public JSON files (for example /data/crossings.json) may be read and reused with credit to BorderPulse and to CBP as the source. Fetch them at a reasonable rate. The files, their fields and their addresses can change or stop without notice, and they come with no guarantee of accuracy or availability.',
          'CBP wait data is U.S. government information. The site’s own text, design, code, charts and the BorderPulse name and logo belong to BorderPulse. Other names and marks belong to their owners.',
        ],
      },
      {
        id: 'acceptable-use',
        heading: 'Using the site',
        paragraphs: [
          'Do not use the site in a way that breaks the law, harms other people, or overloads or disrupts the site (including heavy automated requests). Do not copy the site and present it as your own, remove its credits, or pass off BorderPulse data as coming from another source.',
          'If you send BorderPulse information, for example by email, send only what is needed and make sure it is accurate and yours to share.',
        ],
      },
      {
        id: 'sponsor-terms',
        heading: 'Businesses that buy a sponsored listing',
        paragraphs: [
          'Sponsored listings are billed monthly through Stripe at the price shown on the Feature your business page when you buy. Each listing is reviewed before it goes live; if it is not approved, the payment is refunded.',
          'A sponsor can cancel at any time by emailing hello@borderpulse.com. Cancelling stops the next renewal, and the listing stays up through the month already paid. BorderPulse may remove a listing that is inaccurate, misleading or unlawful, or that breaks these terms.',
          'BorderPulse does not promise any number of views, clicks, calls, patients or sales. The sponsor is responsible for its own licenses and permits, its prices and claims, the services it provides and everything its card says. BorderPulse can decline a listing, and refunds the payment when it does.',
          'Health businesses cannot promise results or cures on their card. A pharmacy card shows the store, its hours and its links; it cannot offer to ship medicine to the United States or to sell prescription medicine without a prescription.',
          'BorderPulse has no paid plans for visitors today.',
        ],
      },
      {
        id: 'liability',
        heading: 'No warranty and limits on liability',
        paragraphs: [
          'The site, the widget and the data files are provided "as is" and "as available", without warranties of any kind, express or implied, including warranties of accuracy, fitness for a particular purpose and non-infringement.',
          'To the fullest extent the law allows, BorderPulse is not liable for any indirect, incidental, special, consequential or punitive damages, or for lost time, missed appointments, travel costs or lost profits, arising from your use of the site or reliance on its information. Where liability cannot be excluded, BorderPulse’s total liability is limited to the greater of the amount you paid BorderPulse in the 12 months before the claim or 100 U.S. dollars. Some places do not allow these limits, so they may not apply to you.',
        ],
      },
      {
        id: 'law',
        heading: 'Governing law',
        paragraphs: [
          'These terms are governed by the laws of the State of California, United States, without regard to its conflict-of-law rules. Any dispute about them is handled in the state or federal courts located in California, unless the law where you live requires otherwise.',
        ],
      },
      {
        id: 'changes',
        heading: 'Changes and contact',
        paragraphs: [
          'When these terms change, the date at the bottom of this page changes. Using the site after a change means you accept the updated terms.',
          'BorderPulse is an independent project run by DIGITO, 5708 Hollister Ave Suite A PMB 1042, Goleta, CA 93117, USA. It is not affiliated with U.S. Customs and Border Protection or any government agency. Questions about these terms: hello@borderpulse.com.',
        ],
      },
    ],
  },
  es: {
    title: 'Términos de uso | BorderPulse',
    description: 'Términos de BorderPulse: la línea viene de los reportes de CBP tal como llegan, los pronósticos son estimaciones y las guías son información, no asesoría.',
    h1: 'Términos de uso',
    intro: 'Estos términos aplican cuando usas borderpulse.com, sus widgets y sus archivos de datos públicos. BorderPulse lo opera DIGITO, y en estos términos "BorderPulse" significa el sitio y DIGITO como su operador. Al usar el sitio los aceptas. Si no estás de acuerdo, por favor no uses el sitio.',
    sections: [
      {
        id: 'wait-times',
        heading: 'La línea es el reporte de CBP, no una garantía',
        paragraphs: [
          'Los tiempos de la línea vienen del feed público de Aduanas y Protección Fronteriza de EE. UU. (CBP). BorderPulse muestra lo que CBP reporta y la hora que CBP dio para cada reporte. Los reportes de CBP pueden llegar tarde, faltar o estar equivocados, y la línea que encuentres en el puente puede ser muy distinta.',
          'BorderPulse no garantiza que ningún tiempo de espera, estado de carril, horario u otra información del sitio sea exacto, completo o actual. No dependas solo de él cuando el tiempo importa, como una cita médica, un vuelo, un turno de trabajo o la entrada a la escuela. Date tiempo de sobra.',
        ],
      },
      {
        id: 'estimates',
        heading: 'Los pronósticos y patrones son estimaciones',
        paragraphs: [
          'El pronóstico de la próxima hora, la comparación con un día normal, las páginas de mejor hora y los patrones de 30 días son estimaciones hechas con reportes anteriores de CBP. Describen lo que pasó antes y pueden fallar sobre lo que pasará después.',
        ],
      },
      {
        id: 'guides',
        heading: 'Las guías son información general',
        paragraphs: [
          'Las guías, los reportes por ciudad y otros artículos son información general para planear un viaje. No son asesoría legal, migratoria, aduanal, fiscal ni médica. Las reglas sobre documentos, mercancías y medicamentos las fijan agencias de gobierno y pueden cambiar. Revisa la fuente oficial enlazada en cada guía antes de viajar.',
          'Las guías de viaje enlazan a las alertas de viaje del Departamento de Estado de EE. UU. BorderPulse no evalúa ni certifica la seguridad de ningún lugar, ruta o negocio. Revisa travel.state.gov antes de ir.',
        ],
        links: [{ href: 'https://travel.state.gov/', label: 'travel.state.gov' }],
      },
      {
        id: 'medical',
        heading: 'Páginas médicas, dentales y de farmacia',
        paragraphs: [
          'Las páginas sobre visitas al dentista, al médico o a la farmacia en México son información de viaje. No son consejo médico y no sustituyen a un profesional con licencia. BorderPulse no examina, califica, recomienda ni respalda a ninguna clínica, médico, dentista o farmacia.',
          'Las clínicas y farmacias son negocios independientes. La atención, el precio, el pago y el resultado son entre tú y el proveedor. Revisa la cédula profesional del proveedor (por ejemplo en el Registro Nacional de Profesionistas) y habla con tu propio médico antes de un tratamiento.',
        ],
      },
      {
        id: 'sponsors-and-ads',
        heading: 'Anuncios patrocinados y enlaces',
        paragraphs: [
          'Los negocios locales pagan por anuncios con la etiqueta Patrocinado. BorderPulse no evalúa ni recomienda a esos negocios. La página de avisos explica cómo funcionan los anuncios.',
          'El sitio enlaza e inserta otros servicios, como sitios de gobierno, cámaras públicas, mapas y sitios de patrocinadores. BorderPulse no los controla y no es responsable de su contenido, disponibilidad ni prácticas.',
        ],
      },
      {
        id: 'widget-and-data',
        heading: 'Widget y archivos de datos públicos',
        paragraphs: [
          'El widget de la línea es gratis en cualquier sitio, comercial o no. Deja visible el enlace "by BorderPulse" debajo y no cambies los tiempos que muestra.',
          'Los archivos JSON públicos (por ejemplo /data/crossings.json) se pueden leer y reutilizar dando crédito a BorderPulse y a CBP como fuente. Consúltalos a un ritmo razonable. Los archivos, sus campos y sus direcciones pueden cambiar o dejar de existir sin aviso, y no tienen garantía de exactitud ni disponibilidad.',
          'Los datos de espera de CBP son información del gobierno de EE. UU. El texto, el diseño, el código, las gráficas, el nombre y el logo de BorderPulse pertenecen a BorderPulse. Otros nombres y marcas pertenecen a sus dueños.',
        ],
      },
      {
        id: 'acceptable-use',
        heading: 'Uso del sitio',
        paragraphs: [
          'No uses el sitio de forma que viole la ley, dañe a otras personas o sature o interrumpa el sitio (incluidas solicitudes automáticas excesivas). No copies el sitio para presentarlo como tuyo, no quites sus créditos y no hagas pasar los datos de BorderPulse como si vinieran de otra fuente.',
          'Si le envías información a BorderPulse, por ejemplo por correo, envía solo lo necesario y asegúrate de que sea correcta y de que puedes compartirla.',
        ],
      },
      {
        id: 'sponsor-terms',
        heading: 'Negocios que compran un anuncio patrocinado',
        paragraphs: [
          'Los anuncios patrocinados se cobran cada mes con Stripe al precio que muestra la página Anuncia tu negocio al momento de la compra. Cada anuncio se revisa antes de publicarse; si no se aprueba, se reembolsa el pago.',
          'Un patrocinador puede cancelar en cualquier momento escribiendo a hello@borderpulse.com. Al cancelar se detiene la siguiente renovación y el anuncio sigue publicado durante el mes ya pagado. BorderPulse puede retirar un anuncio inexacto, engañoso o ilegal, o que no cumpla estos términos.',
          'BorderPulse no promete un número de vistas, clics, llamadas, pacientes ni ventas. El patrocinador es responsable de sus licencias y permisos, sus precios y afirmaciones, los servicios que presta y todo lo que dice su tarjeta. BorderPulse puede rechazar un anuncio y, si lo hace, reembolsa el pago.',
          'Los negocios de salud no pueden prometer resultados ni curas en su tarjeta. La tarjeta de una farmacia muestra la tienda, su horario y sus enlaces; no puede ofrecer enviar medicamentos a Estados Unidos ni vender medicamentos de receta sin receta.',
          'BorderPulse no tiene planes de pago para visitantes hoy.',
        ],
      },
      {
        id: 'liability',
        heading: 'Sin garantía y límites de responsabilidad',
        paragraphs: [
          'El sitio, el widget y los archivos de datos se ofrecen "tal cual" y "según disponibilidad", sin garantías de ningún tipo, expresas o implícitas, incluidas las de exactitud, idoneidad para un fin particular y no infracción.',
          'En la máxima medida que permita la ley, BorderPulse no es responsable de daños indirectos, incidentales, especiales, consecuentes o punitivos, ni de tiempo perdido, citas perdidas, gastos de viaje o ganancias perdidas que surjan del uso del sitio o de confiar en su información. Cuando la responsabilidad no se pueda excluir, la responsabilidad total de BorderPulse se limita a la cantidad mayor entre lo que le pagaste a BorderPulse en los 12 meses anteriores al reclamo y 100 dólares estadounidenses. Algunos lugares no permiten estos límites, así que pueden no aplicarte.',
        ],
      },
      {
        id: 'law',
        heading: 'Ley aplicable',
        paragraphs: [
          'Estos términos se rigen por las leyes del Estado de California, Estados Unidos, sin considerar sus normas de conflicto de leyes. Cualquier disputa sobre ellos se atiende en los tribunales estatales o federales ubicados en California, salvo que la ley de donde vives exija otra cosa.',
        ],
      },
      {
        id: 'changes',
        heading: 'Cambios y contacto',
        paragraphs: [
          'Cuando estos términos cambian, cambia la fecha al final de esta página. Usar el sitio después de un cambio significa que aceptas los términos actualizados.',
          'BorderPulse es un proyecto independiente que opera DIGITO, 5708 Hollister Ave Suite A PMB 1042, Goleta, CA 93117, EE. UU. No está afiliado a Aduanas y Protección Fronteriza de EE. UU. ni a ninguna agencia de gobierno. Dudas sobre estos términos: hello@borderpulse.com.',
        ],
      },
    ],
  },
};

const disclosures = {
  paths: { en: '/disclosures/', es: '/avisos/' },
  en: {
    title: 'Ads, sponsors and AI disclosure | BorderPulse',
    description: 'How local sponsorships work on BorderPulse, how wait times stay independent and how we use AI to write guides.',
    h1: 'How BorderPulse is paid for and made',
    intro: 'BorderPulse is free to use. Local businesses can sponsor a listing, and pages show Google ads. This page explains how we label listings and ads, keep wait data independent and write our guides.',
    sections: [
      {
        id: 'sponsored',
        heading: 'Sponsored listings',
        paragraphs: [
          'Local businesses can pay for a card labeled Sponsored, and some cards were placed at no charge. Every card carries the same label so it is not mistaken for a recommendation, and its links are marked as sponsored. A crossing page or guide shows at most one card, below the wait times or the guide’s answer. A city has at most one business per category. The widget has no ads.',
          'Pages also show Google AdSense ads, including pages with a sponsored card. Medical, dental and pharmacy guides show none. Google picks the ads and, on some pages, where they appear, including at the top of a page. BorderPulse does not choose or endorse them, and an ad is not a sponsored card. The privacy page explains Google’s cookies and how to opt out.',
          'A card shows facts the business gives: its name, city, the services it lists and its links. BorderPulse does not rate, rank, recommend or vet these businesses, and has not evaluated their care or service.',
        ],
      },
      {
        id: 'independence',
        heading: 'Money does not touch the wait data',
        paragraphs: [
          'Sponsors do not change wait times, forecasts, best-time pages, rankings or the order in which crossings are listed. Wait times are CBP’s reports as received. Which crossing looks fastest depends only on those reports.',
          'BorderPulse is run by DIGITO, 5708 Hollister Ave Suite A PMB 1042, Goleta, CA 93117, USA. It is not affiliated with U.S. Customs and Border Protection or any government agency.',
        ],
      },
      {
        id: 'how-guides-are-made',
        heading: 'How guides and reports are written',
        paragraphs: [
          'BorderPulse uses AI tools to research and draft guides, translations and reports. Facts such as documents, lane rules, hours and drive times are checked against the official or primary sources each guide links. Guides with a named author are reviewed before they are published.',
          'Reports bylined "BorderPulse" are written by AI, or from AI-assisted templates, using CBP data and recorded sources, and are published without individual human review. Wait times themselves are not written by AI: they are CBP’s numbers.',
          'Photos and maps are not AI-generated. If you find an error, email hello@borderpulse.com and it will be checked.',
        ],
      },
      {
        id: 'no-reviews',
        heading: 'No reviews or testimonials',
        paragraphs: [
          'BorderPulse does not publish customer reviews, ratings or testimonials of businesses. Traffic figures on the Feature your business page name their source and date.',
        ],
      },
    ],
  },
  es: {
    title: 'Avisos sobre publicidad, patrocinios e IA | BorderPulse',
    description: 'Cómo funcionan los patrocinios locales en BorderPulse, cómo se mantienen independientes los datos de la línea y cómo usamos la IA al redactar las guías.',
    h1: 'Cómo se paga y se hace BorderPulse',
    intro: 'BorderPulse es gratis. Los negocios locales pueden patrocinar un espacio, y las páginas muestran anuncios de Google. Aquí explicamos cómo identificamos los anuncios, mantenemos independientes los datos de la línea y redactamos las guías.',
    sections: [
      {
        id: 'sponsored',
        heading: 'Anuncios patrocinados',
        paragraphs: [
          'Los negocios locales pueden pagar por una tarjeta con la etiqueta Patrocinado, y algunas tarjetas se publicaron sin costo. Todas llevan la misma etiqueta para que no se confundan con una recomendación, y sus enlaces se marcan como patrocinados. Cada cruce o guía muestra como máximo una tarjeta, debajo de la línea o de la respuesta de la guía. Cada ciudad tiene como máximo un negocio por categoría. El widget no tiene anuncios.',
          'Las páginas también muestran anuncios de Google AdSense, incluso las que tienen una tarjeta patrocinada. Las guías médicas, dentales y de farmacia no muestran ninguno. Google elige los anuncios y, en algunas páginas, dónde aparecen, incluso arriba de la página. BorderPulse no los escoge ni los respalda, y un anuncio no es una tarjeta patrocinada. La página de privacidad explica las cookies de Google y cómo excluirte.',
          'La tarjeta muestra datos que da el negocio: nombre, ciudad, los servicios que anuncia y sus enlaces. BorderPulse no califica, ordena, recomienda ni verifica a estos negocios, y no ha evaluado su atención ni su servicio.',
        ],
      },
      {
        id: 'independence',
        heading: 'El dinero no toca los datos de la línea',
        paragraphs: [
          'Los patrocinadores no cambian los tiempos de espera, los pronósticos, las páginas de mejor hora, las clasificaciones ni el orden en que aparecen los cruces. La línea es el reporte de CBP tal como llega. Qué cruce se ve más rápido depende solo de esos reportes.',
          'BorderPulse lo opera DIGITO, 5708 Hollister Ave Suite A PMB 1042, Goleta, CA 93117, EE. UU. No está afiliado a Aduanas y Protección Fronteriza de EE. UU. ni a ninguna agencia de gobierno.',
        ],
      },
      {
        id: 'how-guides-are-made',
        heading: 'Cómo se escriben las guías y los reportes',
        paragraphs: [
          'BorderPulse usa herramientas de IA para investigar y redactar guías, traducciones y reportes. Datos como documentos, reglas de carriles, horarios y tiempos de manejo se revisan contra las fuentes oficiales o primarias que enlaza cada guía. Las guías con autor se revisan antes de publicarse.',
          'Los reportes firmados por "BorderPulse" los escribe la IA, o salen de plantillas asistidas por IA, con datos de CBP y fuentes registradas, y se publican sin revisión humana individual. Los tiempos de la línea no los escribe la IA: son los números de CBP.',
          'Las fotos y los mapas no se generan con IA. Si encuentras un error, escribe a hello@borderpulse.com y se revisará.',
        ],
      },
      {
        id: 'no-reviews',
        heading: 'Sin reseñas ni testimonios',
        paragraphs: [
          'BorderPulse no publica reseñas, calificaciones ni testimonios de clientes sobre negocios. Las cifras de tráfico de la página Anuncia tu negocio indican su fuente y su fecha.',
        ],
      },
    ],
  },
};

const accessibility = {
  paths: { en: '/accessibility/', es: '/accesibilidad/' },
  en: {
    title: 'Accessibility | BorderPulse',
    description: 'How BorderPulse is built to be usable with a keyboard, a screen reader and a small phone, its known limits, and how to report a barrier.',
    h1: 'Accessibility',
    intro: 'BorderPulse is meant to be usable by everyone who crosses, on any phone. This page describes what the site does today, where it falls short, and how to tell us about a problem.',
    sections: [
      {
        id: 'what-works',
        heading: 'What the site does',
        paragraphs: [
          'Every page is in English and Spanish, and each page declares its language so screen readers pronounce it correctly. A "Skip to content" link is the first thing a keyboard reaches. Buttons and links are sized for touch.',
          'Wait levels are written as words (Light, Moderate, Heavy) and as minutes, not shown by color alone. Light and dark themes are available from the top bar.',
          'Every crossing’s wait is listed as text on the home page and on its own page, so the map is not the only way to find it.',
        ],
      },
      {
        id: 'known-limits',
        heading: 'Known limits',
        paragraphs: [
          'The map and the charts are visual. Their main facts also appear as text on the same pages, but not every point on a chart has a text equivalent.',
          'Camera players and embedded maps come from other services, and BorderPulse does not control how accessible they are.',
          'The site has not had a formal accessibility audit.',
        ],
      },
      {
        id: 'report',
        heading: 'Report a barrier',
        paragraphs: [
          'If something on the site is hard to use with your device or assistive technology, email hello@borderpulse.com. Tell us the page, what you were trying to do, and the device, browser and assistive technology you use. We can also send you the information you need another way. Letters can go to DIGITO, 5708 Hollister Ave Suite A PMB 1042, Goleta, CA 93117, USA.',
        ],
      },
    ],
  },
  es: {
    title: 'Accesibilidad | BorderPulse',
    description: 'Cómo está hecho BorderPulse para usarse con teclado, lector de pantalla y teléfonos pequeños, sus límites conocidos y cómo reportar una barrera.',
    h1: 'Accesibilidad',
    intro: 'BorderPulse está pensado para que lo use cualquier persona que cruza, en cualquier teléfono. Esta página describe lo que hace el sitio hoy, dónde se queda corto y cómo avisarnos de un problema.',
    sections: [
      {
        id: 'what-works',
        heading: 'Lo que hace el sitio',
        paragraphs: [
          'Cada página está en inglés y en español, y declara su idioma para que los lectores de pantalla la pronuncien bien. Un enlace "Ir al contenido" es lo primero que alcanza el teclado. Los botones y enlaces tienen tamaño para tocarse con el dedo.',
          'Los niveles de la línea se escriben con palabras (Corta, Moderada, Larga) y en minutos, no solo con color. Hay tema claro y oscuro en la barra superior.',
          'La línea de cada cruce aparece como texto en la página de inicio y en su propia página, así que el mapa no es la única forma de encontrarla.',
        ],
      },
      {
        id: 'known-limits',
        heading: 'Límites conocidos',
        paragraphs: [
          'El mapa y las gráficas son visuales. Sus datos principales también aparecen como texto en las mismas páginas, pero no todos los puntos de una gráfica tienen equivalente en texto.',
          'Los reproductores de cámaras y los mapas insertados vienen de otros servicios, y BorderPulse no controla qué tan accesibles son.',
          'El sitio no ha tenido una auditoría formal de accesibilidad.',
        ],
      },
      {
        id: 'report',
        heading: 'Reporta una barrera',
        paragraphs: [
          'Si algo del sitio es difícil de usar con tu dispositivo o tecnología de apoyo, escribe a hello@borderpulse.com. Dinos la página, lo que intentabas hacer y el dispositivo, navegador y tecnología de apoyo que usas. También podemos enviarte la información que necesitas de otra forma. Las cartas pueden enviarse a DIGITO, 5708 Hollister Ave Suite A PMB 1042, Goleta, CA 93117, EE. UU.',
        ],
      },
    ],
  },
};

export const LEGAL_PAGES = { terms, disclosures, accessibility };

// Every route, for App.jsx, the prerender, the sitemap and tests.
export const LEGAL_ROUTES = Object.entries(LEGAL_PAGES).flatMap(([key, page]) =>
  ['en', 'es'].map((lang) => ({ key, lang, path: page.paths[lang], twin: page.paths[lang === 'en' ? 'es' : 'en'] })));

export function legalPage(key, lang = 'en') {
  const page = LEGAL_PAGES[key];
  if (!page) return null;
  const l = lang === 'es' ? 'es' : 'en';
  return { key, lang: l, path: page.paths[l], twin: page.paths[l === 'en' ? 'es' : 'en'], paths: page.paths, updated: LEGAL_UPDATED[l], ...page[l] };
}

// Link labels used in the footer and menus.
export const LEGAL_LINK_LABELS = {
  en: { terms: 'Terms', disclosures: 'Ads and AI disclosure', accessibility: 'Accessibility', doNotSell: 'Do not sell or share my info' },
  es: { terms: 'Términos', disclosures: 'Avisos de publicidad e IA', accessibility: 'Accesibilidad', doNotSell: 'No vender ni compartir mis datos' },
};
