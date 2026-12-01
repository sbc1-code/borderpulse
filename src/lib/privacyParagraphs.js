// Shared disclosure text for React and visible HTML before JavaScript.
const paragraphs = {
  "cameras": {
    "es": "El panel y algunas páginas de cruces ofrecen cámaras públicas y enlaces a fuentes oficiales. Seleccionar una vista carga un reproductor de YouTube o IPCamLive, o una imagen de Caltrans; tu navegador se conecta directamente con ese servicio. Algunos enlaces abren la página del proveedor. Sus solicitudes, el acceso y la disponibilidad de las cámaras dependen del proveedor.",
    "en": "The dashboard and some crossing pages offer public cameras and links to official sources. Selecting a view loads a YouTube or IPCamLive player, or a Caltrans image; your browser connects directly to that service. Some links open the provider’s website. Its requests, access and camera availability depend on the provider."
  },
  "publicSite": {
    "es": "Border Pulse funciona sin cuenta. Las preferencias de idioma, tema y filtros, los cruces que guardas y el carril que eliges pueden guardarse en el almacenamiento local del navegador; se quedan en este dispositivo. Los tiempos de espera provienen del feed público de U.S. Customs and Border Protection.",
    "en": "Border Pulse works without an account. Language, theme and filter preferences, the crossings you save and the lane you choose may be saved in your browser’s local storage; they stay on this device. Wait times come from the public U.S. Customs and Border Protection feed."
  },
  "analytics": {
    "es": "Las vistas de página, los clics en anuncios patrocinados y algunas acciones (guardar un cruce, compartir, agregar el sitio a la pantalla de inicio, abrir una guía) se miden con Umami, una analítica sin cookies. Esos registros llevan el nombre del cruce o de la guía, no texto escrito por ti. Los anuncios patrocinados son espacios de negocios locales y están marcados como tales. Border Pulse no recibe documentos de viaje ni ubicación precisa.",
    "en": "Page views, clicks on sponsored listings and a few actions (saving a crossing, sharing, adding the site to a home screen, opening a guide) are measured with Umami, a cookieless analytics service. Those records carry the crossing or guide name, not text you type. Sponsored listings are placements from local businesses and are labeled as such. Border Pulse does not receive travel documents or precise location."
  },
  "clinicRequests": {
    "es": "Las guías médicas de Ciudad Juárez incluyen un formulario para pedir información a una clínica. Al usarlo, tu app de correo se abre con la solicitud dirigida a hello@borderpulse.com y no se envía nada hasta que presionas Enviar. El correo llega a esa bandeja con tu nombre, cómo quieres que te respondan (correo o número de WhatsApp), el tratamiento, cuándo piensas ir y la nota que escribas. Border Pulse lee la solicitud y puede compartirla con una clínica de Ciudad Juárez que ofrezca ese tratamiento para que te responda; el formulario pide tu consentimiento para eso. Umami registra el envío solo con el tipo de tratamiento, el plazo y el medio de respuesta, sin nombre, número ni nota.",
    "en": "The Ciudad Juárez medical guides include a form to ask a clinic for information. Using it opens your email app with the request addressed to hello@borderpulse.com, and nothing is sent until you press Send. The email reaches that inbox with your name, how you want to be contacted (email or a WhatsApp number), the treatment, when you plan to go and any note you write. Border Pulse reads the request and may share it with a clinic in Ciudad Juárez that offers that treatment so it can reply to you; the form asks for your consent to that. Umami records the submission with the treatment type, timing and reply method only, without a name, number or note."
  },
  "waitAlerts": {
    "es": "Las páginas de cruces ofrecen alertas de espera. La opción en el navegador guarda el cruce, el carril y el nivel elegido en el almacenamiento local y revisa cada actualización mientras la página está abierta; nada de eso sale del navegador. Las alertas a este dispositivo guardan, en el almacenamiento privado de Border Pulse en Vercel, el cruce, el carril, el nivel, el idioma y la dirección de notificación que entrega tu navegador; el aviso pasa por el servicio de notificaciones de tu navegador (Google, Mozilla, Apple o Microsoft). Las alertas por correo guardan el cruce, el carril, el nivel, el idioma y tu correo; empiezan solo después de que presionas Confirmar en el correo de confirmación, y las solicitudes sin confirmar se borran después de 48 horas. Los correos se envían con Resend y cada uno trae un enlace para cancelar con un clic. Cancelar borra el registro de esa alerta. Umami cuenta las alertas creadas, confirmadas y enviadas solo con el cruce, el carril, el nivel y el medio, sin correo ni dirección de notificación. Para cualquier pregunta, escribe a hello@borderpulse.com.",
    "en": "Crossing pages offer wait alerts. The in-browser option saves the crossing, lane and chosen level in local storage and checks each update while the page is open; none of that leaves the browser. Alerts to this device store, in Border Pulse’s private storage on Vercel, the crossing, lane, level, language and the notification address your browser provides; the notice travels through your browser’s push service (Google, Mozilla, Apple or Microsoft). Email alerts store the crossing, lane, level, language and your email address; they start only after you press Confirm in the confirmation email, and unconfirmed requests are deleted after 48 hours. Emails are sent with Resend, and each one has a one-click link to stop the alert. Stopping an alert deletes its record. Umami counts alerts set, confirmed and sent with the crossing, lane, level and method only, without an email or notification address. For questions, write to hello@borderpulse.com."
  },
  "adsterra": {
    "es": "Border Pulse muestra anuncios de terceros para ayudar a mantener la plataforma. Las páginas con espacio publicitario (inicio, cruces, reportes por ciudad, guías, mejor hora, comparar, a pie o en auto, carril rápido y el atlas) cargan el script publicitario de Adsterra, salvo cuando la página muestra un patrocinador en su lugar; los anuncios pueden no mostrarse si el servicio o el navegador los bloquea. El script no se carga cuando la zona horaria del navegador corresponde a la Unión Europea, el Espacio Económico Europeo, el Reino Unido o Suiza, cuando eliges no vender ni compartir tus datos en este navegador, ni cuando el navegador envía una señal de Global Privacy Control.",
    "en": "Border Pulse displays third-party ads to help support the platform. Pages with an ad slot (home, crossing pages, city reports, guides, best time, compare, walk or drive, lane flips and the atlas) load Adsterra’s advertising script, unless the page shows a sponsor instead; ads may not appear if the service or browser blocks them. The script is not loaded when the browser’s time zone is set to one in the European Union, the European Economic Area, the United Kingdom or Switzerland, after you opt out of selling or sharing on this browser, or when the browser sends a Global Privacy Control signal."
  },
  "adsterraData": {
    "es": "Cuando se carga el script, tu navegador se conecta directamente con Adsterra. Su aviso de privacidad indica que puede procesar datos técnicos como la dirección IP, información del navegador y dispositivo, detalles de anuncios y datos de uso. Adsterra también describe el uso de cookies y otras tecnologías; las tecnologías concretas pueden variar según el anuncio o la campaña.",
    "en": "When the script loads, your browser connects directly to Adsterra. Its privacy notice says it may process technical data such as IP address, browser and device information, ad details, and usage data. Adsterra also describes its use of cookies and other technologies; the specific technologies may vary by ad or campaign."
  },
  "adsterraChoices": {
    "es": "Puedes apagar el script publicitario en este navegador en la sección No vender ni compartir mis datos, más abajo. La configuración del navegador o un bloqueador también puede impedir que el anuncio se cargue; consulta las políticas de Adsterra para gestionar sus cookies y prácticas de datos.",
    "en": "You can turn the ad script off on this browser in the Do not sell or share my info section below. Browser settings or an ad blocker can also prevent the ad from loading; see Adsterra’s policies for information about its cookies and data practices."
  }
};

export function privacyParagraphs(lang = 'en') {
  return Object.fromEntries(Object.entries(paragraphs).map(([key, value]) => [key, value[lang === 'es' ? 'es' : 'en']]));
}

// Sections added Dec 1, 2026: who handles data, U.S. state rights, Europe,
// retention, children, requests and changes. Describe what runs today.
const rightsSections = [
  {
    id: 'service-providers',
    heading: { en: 'Services that handle data', es: 'Servicios que manejan datos' },
    paragraphs: {
      en: [
        'Like any website, every page request reaches the services below with technical details such as your IP address, browser and device type, and the page you asked for.',
        'Vercel hosts the site and serves it over HTTPS. Umami measures visits without cookies. Adsterra serves network ads on pages with an ad slot, as described above. YouTube, IPCamLive and Caltrans serve a camera only when you select it. Stripe handles payments from businesses that buy a sponsored listing; card details go to Stripe, not to Border Pulse.',
      ],
      es: [
        'Como en cualquier sitio web, cada solicitud de página llega a los servicios de abajo con datos técnicos como tu dirección IP, tipo de navegador y dispositivo, y la página que pediste.',
        'Vercel aloja el sitio y lo sirve con HTTPS. Umami mide las visitas sin cookies. Adsterra muestra publicidad de red en las páginas con espacio publicitario, como se describe arriba. YouTube, IPCamLive y Caltrans muestran una cámara solo cuando la seleccionas. Stripe procesa los pagos de los negocios que compran un anuncio patrocinado; los datos de la tarjeta van a Stripe, no a Border Pulse.',
      ],
    },
  },
  {
    id: 'us-state-rights',
    heading: { en: 'California and other U.S. state privacy rights', es: 'Derechos de privacidad en California y otros estados de EE. UU.' },
    paragraphs: {
      en: [
        'In the last 12 months, the site has collected these categories of personal information: identifiers and internet activity (IP address, browser and device details, pages viewed and the actions listed above) through hosting, analytics and, where it loads, the ad network; approximate location inferred from an IP address by those services; and, only if you send a clinic request, contact details and the details of your request. The treatment named in a clinic request can be health information. Border Pulse uses it only to answer the request and, with your consent, to pass it to a clinic.',
        'Border Pulse does not sell personal information for money. Loading the Adsterra ad script lets Adsterra collect identifiers and browsing data for advertising, which California and some other states may treat as a "sale" or "sharing" of personal information. Border Pulse does not use information from clinic requests for advertising.',
        'You can ask to know, delete or correct personal information Border Pulse holds about you, and you will not be treated differently for asking. See How to make a request below.',
      ],
      es: [
        'En los últimos 12 meses, el sitio ha recopilado estas categorías de información personal: identificadores y actividad en internet (dirección IP, datos del navegador y del dispositivo, páginas vistas y las acciones descritas arriba) a través del alojamiento, la analítica y, donde se carga, la red de publicidad; ubicación aproximada que esos servicios deducen de una dirección IP; y, solo si envías una solicitud a una clínica, datos de contacto y los detalles de tu solicitud. El tratamiento que indicas en una solicitud a clínicas puede ser información de salud. Border Pulse la usa solo para atender la solicitud y, con tu consentimiento, para pasarla a una clínica.',
        'Border Pulse no vende información personal a cambio de dinero. Cargar el script publicitario de Adsterra le permite a Adsterra recopilar identificadores y datos de navegación para publicidad, lo que California y otros estados pueden considerar una "venta" o un "intercambio" de información personal. Border Pulse no usa la información de las solicitudes a clínicas para publicidad.',
        'Puedes pedir conocer, borrar o corregir la información personal que Border Pulse tenga sobre ti, y no recibirás un trato distinto por pedirlo. Consulta Cómo hacer una solicitud, más abajo.',
      ],
    },
  },
  {
    id: 'do-not-sell',
    heading: { en: 'Do not sell or share my info', es: 'No vender ni compartir mis datos' },
    paragraphs: {
      en: [
        'Use the switch in this section to stop the ad script from loading on this browser. The choice is saved in this browser’s local storage, so it applies on this device and browser only, until you clear the site’s data or switch it back. Pages then show no network ad; sponsored listings, which are labeled and load no ad script, may still appear.',
        'If your browser sends a Global Privacy Control (GPC) signal, Border Pulse treats it as the same opt-out and does not load the ad script.',
      ],
      es: [
        'Usa el interruptor de esta sección para que el script publicitario no se cargue en este navegador. La elección se guarda en el almacenamiento local de este navegador, así que aplica solo en este dispositivo y navegador, hasta que borres los datos del sitio o la cambies. Las páginas ya no muestran publicidad de red; los anuncios patrocinados, que están etiquetados y no cargan ningún script publicitario, pueden seguir apareciendo.',
        'Si tu navegador envía una señal de Global Privacy Control (GPC), Border Pulse la trata como la misma elección y no carga el script publicitario.',
      ],
    },
  },
  {
    id: 'europe',
    heading: { en: 'Visitors in Europe and the UK', es: 'Visitantes en Europa y el Reino Unido' },
    paragraphs: {
      en: [
        'Border Pulse is run from the United States for people crossing the U.S.-Mexico border. In EU, EEA, UK and Swiss time zones the ad script does not load. Hosting and cookieless analytics rely on the legitimate interest in running, securing and measuring the site; clinic requests rely on your consent, which you can withdraw by email.',
        'Data may be processed in the United States and other countries where these services operate. You can ask for access, correction, deletion or a copy of your data, or object to its use, and you can complain to your local data protection authority.',
      ],
      es: [
        'Border Pulse se opera desde Estados Unidos para personas que cruzan la frontera entre EE. UU. y México. En zonas horarias de la UE, el EEE, el Reino Unido y Suiza el script publicitario no se carga. El alojamiento y la analítica sin cookies se basan en el interés legítimo de operar, proteger y medir el sitio; las solicitudes a clínicas se basan en tu consentimiento, que puedes retirar por correo.',
        'Los datos pueden procesarse en Estados Unidos y en otros países donde operan estos servicios. Puedes pedir acceso, corrección, borrado o una copia de tus datos, u oponerte a su uso, y puedes presentar una queja ante tu autoridad local de protección de datos.',
      ],
    },
  },
  {
    id: 'retention',
    heading: { en: 'How long data is kept', es: 'Cuánto tiempo se guardan los datos' },
    paragraphs: {
      en: [
        'Preferences in local storage stay on your device until you clear them. Clinic requests and other emails stay in the Border Pulse inbox until they are deleted, and you can ask for yours to be deleted at any time. Vercel, Umami, Adsterra and Stripe keep their own records under their own policies.',
      ],
      es: [
        'Las preferencias en el almacenamiento local se quedan en tu dispositivo hasta que las borres. Las solicitudes a clínicas y otros correos se quedan en la bandeja de Border Pulse hasta que se borran, y puedes pedir que se borren los tuyos en cualquier momento. Vercel, Umami, Adsterra y Stripe guardan sus propios registros según sus propias políticas.',
      ],
    },
  },
  {
    id: 'children',
    heading: { en: 'Children', es: 'Menores de edad' },
    paragraphs: {
      en: [
        'Border Pulse is a general-audience site for travelers. It is not directed to children under 13 and does not knowingly collect personal information from them. If a child under 13 sent Border Pulse a request, email hello@borderpulse.com to have it deleted.',
      ],
      es: [
        'Border Pulse es un sitio para viajeros de público general. No está dirigido a menores de 13 años y no recopila a sabiendas información personal de ellos. Si un menor de 13 años le envió una solicitud a Border Pulse, escribe a hello@borderpulse.com para que se borre.',
      ],
    },
  },
  {
    id: 'requests',
    heading: { en: 'How to make a request', es: 'Cómo hacer una solicitud' },
    paragraphs: {
      en: [
        'To ask what Border Pulse holds about you, or to correct or delete it, email hello@borderpulse.com from the address you used, or tell us the WhatsApp number you gave. This works wherever you live, including requests under California, European and UK law and the ARCO rights in Mexico. Border Pulse may ask for details to confirm the request is yours. An authorized agent can make a request for you with your written permission.',
        'Border Pulse has no accounts, so it cannot link browsing on the site to a name. Most of what the site uses stays in your browser, and you can clear it in your browser settings.',
      ],
      es: [
        'Para saber qué tiene Border Pulse sobre ti, o para corregirlo o borrarlo, escribe a hello@borderpulse.com desde el correo que usaste, o indícanos el número de WhatsApp que diste. Esto aplica donde vivas, incluidas las solicitudes bajo leyes de California, Europa y el Reino Unido y los derechos ARCO en México. Border Pulse puede pedirte datos para confirmar que la solicitud es tuya. Un agente autorizado puede hacer la solicitud por ti con tu permiso por escrito.',
        'Border Pulse no tiene cuentas, así que no puede vincular la navegación en el sitio con un nombre. Casi todo lo que usa el sitio se queda en tu navegador, y puedes borrarlo en la configuración del navegador.',
      ],
    },
  },
  {
    id: 'changes',
    heading: { en: 'Changes to this notice', es: 'Cambios a este aviso' },
    paragraphs: {
      en: ['When this notice changes, the date at the bottom of the page changes. The terms of use and the ads and AI disclosure explain the rest of how the site works.'],
      es: ['Cuando este aviso cambia, cambia la fecha al final de la página. Los términos de uso y los avisos de publicidad e IA explican el resto de cómo funciona el sitio.'],
    },
    links: {
      en: [{ href: '/terms/', label: 'Terms of use' }, { href: '/disclosures/', label: 'Ads and AI disclosure' }],
      es: [{ href: '/terminos/', label: 'Términos de uso' }, { href: '/avisos/', label: 'Avisos de publicidad e IA' }],
    },
  },
];

export function privacyRightsSections(lang = 'en') {
  const l = lang === 'es' ? 'es' : 'en';
  return rightsSections.map(({ id, heading, paragraphs: text, links }) => ({
    id,
    heading: heading[l],
    paragraphs: text[l],
    links: links ? links[l] : [],
  }));
}
