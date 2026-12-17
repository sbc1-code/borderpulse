// Shared disclosure text for React and visible HTML before JavaScript.
const paragraphs = {
  "cameras": {
    "es": "Cuando cargas una cámara, tu navegador se conecta al proveedor. Los videos de YouTube e IPCamLive se cargan al seleccionarlos. Las imágenes de Caltrans o de la Ciudad de Laredo pueden cargarse al aparecer en pantalla. El proveedor puede recibir tu dirección IP y datos del navegador. Algunos enlaces abren su sitio.",
    "en": "Your browser connects to the camera provider when it loads a view. YouTube and IPCamLive players load when selected. Still images from Caltrans or the City of Laredo may load as they come into view. The provider can receive your IP address and browser details. Some links open the provider’s website."
  },
  "publicSite": {
    "es": "BorderPulse funciona sin cuenta. Este navegador puede guardar tu idioma, tema, filtros, zona, cruces y carril. Si eliges Cerca de mí y das permiso, el panel usa tu ubicación para buscar cruces cercanos. Conserva coordenadas redondeadas en memoria mientras el panel está abierto y borra la copia local anterior cuando el almacenamiento está disponible. La zona seleccionada puede aparecer en la dirección de la página.",
    "en": "BorderPulse works without an account. Your browser may save your language, theme, filters, area, crossings and lane. If you choose Near me and allow access, the dashboard uses your location to find nearby crossings. It keeps rounded coordinates in memory while the dashboard is open and clears the previous local copy when storage is available. The selected area may appear in the page URL."
  },
  "analytics": {
    "es": "Umami mide visitas y acciones como guardar un cruce, compartir una página y abrir una guía o un anuncio patrocinado. Los eventos pueden incluir el cruce o la guía. Configuramos Umami para respetar la señal Do Not Track y omitir los parámetros y fragmentos de la dirección de la página.",
    "en": "Umami measures visits and actions such as saving a crossing, sharing a page, opening a guide or clicking a sponsored listing. Events may include the crossing or guide name. We configure Umami to honor Do Not Track and omit queries and fragments from the page URL."
  },
  "clinicRequests": {
    "es": "El formulario de las guías médicas de Ciudad Juárez abre un borrador en tu app de correo. Puedes revisarlo o descartarlo. Si lo envías, hello@borderpulse.com recibe tu nombre, cómo prefieres que te contacten, el tratamiento, cuándo piensas ir, la nota que escribas y la dirección de la guía. Con tu consentimiento, BorderPulse puede compartir tu solicitud con una clínica de Ciudad Juárez para que te responda. Las páginas que muestran el formulario no cargan Umami ni publicidad de red. La página anterior puede registrar que abriste la guía.",
    "en": "The form on Ciudad Juárez medical guides opens a draft in your email app. You can review or discard it. If you send it, hello@borderpulse.com receives your name, contact preference, requested treatment, planned timing, any note and the guide URL. With your consent, BorderPulse may share your request with a Ciudad Juárez clinic so it can reply. Documents containing this form load neither Umami nor network ads. The referring page may record that you opened the guide."
  },
  "waitAlerts": {
    "es": "Las alertas en esta pestaña guardan el cruce, el carril y el límite en el navegador y revisan las esperas mientras la página está abierta. Umami puede recibir esos datos y el tipo de alerta al crear, activar o cancelar una alerta. Si se ofrece una alerta por correo o en el dispositivo y te suscribes, BorderPulse guarda también el idioma y tu correo o la dirección de notificación en almacenamiento privado de Vercel. Las alertas por correo requieren confirmación y se envían con Resend. Las alertas del dispositivo pasan por el servicio de notificaciones de tu navegador. Al cancelar una alerta se elimina su registro. Para consultas, escribe a hello@borderpulse.com.",
    "en": "This-tab alerts save the crossing, lane and threshold in the browser and check waits while the page is open. Umami may receive those details and the alert method when alerts are set, triggered or stopped. If email or device alerts are offered and you subscribe, BorderPulse also stores your language and email or push subscription in private Vercel storage. Email alerts require confirmation and use Resend. Device alerts use your browser’s push provider. Unsubscribing deletes the alert record. For help, email hello@borderpulse.com."
  },
  "adsterra": {
    "es": "Adsterra puede mostrar anuncios para financiar BorderPulse. El sitio bloquea el script en las guías con formulario para clínicas, cuando no puede verificar tus preferencias o la zona horaria y en las zonas horarias de la Unión Europea, el Espacio Económico Europeo, el Reino Unido y Suiza. La zona horaria puede no coincidir con tu ubicación. Puedes excluirte aquí o con Global Privacy Control.",
    "en": "Adsterra may serve ads to support BorderPulse. The site blocks its script on guides with clinic forms, when it cannot verify browser preferences or the time zone, and in EU, EEA, UK and Swiss time zones. A time zone may differ from your actual location. You can opt out here or with Global Privacy Control."
  },
  "adsterraData": {
    "es": "Cuando se carga el script, tu navegador se conecta directamente con Adsterra. Su aviso de privacidad indica que puede procesar datos técnicos como la dirección IP, información del navegador y dispositivo, detalles de anuncios y datos de uso. Adsterra también describe el uso de cookies y otras tecnologías; las tecnologías concretas pueden variar según el anuncio o la campaña.",
    "en": "When the script loads, your browser connects directly to Adsterra. Its privacy notice says it may process technical data such as IP address, browser and device information, ad details, and usage data. Adsterra also describes its use of cookies and other technologies; the specific technologies may vary by ad or campaign."
  },
  "adNavigation": {
    "es": "Antes de cargar Adsterra, BorderPulse comprueba si el navegador permite detectar saltos automáticos a otros sitios. Si no es así, omite el anuncio. La página intenta cancelar esos saltos cuando el navegador lo permite y puede enviar un aviso sin la ruta de origen, la dirección de destino ni cookies. El monitor conserva en caché solo la hora del aviso más reciente hasta 24 horas. El servicio de alojamiento procesa la solicitud en sus registros técnicos.",
    "en": "Before loading Adsterra, BorderPulse checks whether the browser can detect automatic jumps to other sites. If it cannot, the ad is skipped. The page tries to cancel those jumps when the browser allows it and may send a warning without the page path, destination address or cookies. The monitor caches only the time of the most recent warning for up to 24 hours. Our hosting provider processes the request in its technical logs."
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
export const PRIVACY_UPDATED = {
  en: 'Updated: December 16, 2026.',
  es: 'Actualizado: 16 de diciembre de 2026.',
};

const rightsSections = [
  {
    id: 'operator',
    heading: { en: 'Who runs BorderPulse', es: 'Quién opera BorderPulse' },
    paragraphs: {
      en: [
        'BorderPulse is run by DIGITO, which decides how the information described on this page is used. Mailing address: DIGITO, 5708 Hollister Ave Suite A PMB 1042, Goleta, CA 93117, USA. Email: hello@borderpulse.com.',
      ],
      es: [
        'BorderPulse lo opera DIGITO, que es el responsable de decidir cómo se usa la información descrita en esta página. Domicilio para correspondencia: DIGITO, 5708 Hollister Ave Suite A PMB 1042, Goleta, CA 93117, EE. UU. Correo: hello@borderpulse.com.',
      ],
    },
  },
  {
    id: 'health-data',
    heading: { en: 'Health information in clinic requests', es: 'Información de salud en solicitudes a clínicas' },
    paragraphs: {
      en: [
        'The treatment you name in a clinic request can be health information, and some U.S. states, such as Washington and Nevada, treat it as consumer health data. BorderPulse collects it only when you send a request, uses it only to answer that request, and passes it to a clinic only after you check the consent box on the form. The clinic is an independent business that answers under its own privacy notice, and it may be a BorderPulse sponsor. BorderPulse does not sell this information or use it for advertising.',
        'You can withdraw your consent, or ask to see or delete your request, by emailing hello@borderpulse.com. Withdrawing stops BorderPulse from passing on your request; a clinic that already received it keeps its own copy under its own policies.',
      ],
      es: [
        'El tratamiento que mencionas en una solicitud a una clínica puede ser información de salud, y algunos estados de EE. UU., como Washington y Nevada, la consideran datos de salud del consumidor. En México es un dato personal sensible. BorderPulse la recibe solo cuando envías una solicitud, la usa solo para atenderla y la pasa a una clínica solo después de que marcas la casilla de consentimiento del formulario. La clínica es un negocio independiente que responde bajo su propio aviso de privacidad, y puede ser patrocinador de BorderPulse. BorderPulse no vende esta información ni la usa para publicidad.',
        'Puedes retirar tu consentimiento, o pedir ver o borrar tu solicitud, escribiendo a hello@borderpulse.com. Al retirarlo, BorderPulse deja de pasar tu solicitud; una clínica que ya la recibió guarda su propia copia según sus propias políticas.',
      ],
    },
  },
  {
    id: 'service-providers',
    heading: { en: 'Services that handle data', es: 'Servicios que manejan datos' },
    paragraphs: {
      en: [
        'Vercel receives the requested URL, IP address and browser information when serving a page. Other providers receive technical details when your browser connects to them.',
        'Umami measures visits without cookies. Adsterra supplies network ads where enabled. Camera providers are listed above. Stripe processes payments for sponsored listings and receives the payment card details.',
      ],
      es: [
        'Vercel recibe la dirección de la página solicitada, tu dirección IP y datos del navegador al servir la página. Otros proveedores reciben datos técnicos cuando tu navegador se conecta a ellos.',
        'Umami mide las visitas sin cookies. Adsterra sirve publicidad de red donde está habilitada. Los proveedores de cámaras se indican arriba. Stripe procesa los pagos de anuncios patrocinados y recibe los datos de la tarjeta.',
      ],
    },
  },
  {
    id: 'us-state-rights',
    heading: { en: 'California and other U.S. state privacy rights', es: 'Derechos de privacidad en California y otros estados de EE. UU.' },
    paragraphs: {
      en: [
        'In the last 12 months, hosting, analytics and advertising services may have received IP addresses, browser and device details, pages viewed, actions on the site and approximate locations inferred from IP addresses. If you email a clinic request, BorderPulse receives your contact details and the request. We use it to answer you and, with your consent, to pass it to a clinic.',
        'Before the December 16, 2026 update, opening a clinic email draft could send the guide, treatment category, timing and preferred reply method to Umami even if you never sent the email. That event excluded your name, phone number and note. The update stopped these events. Earlier records may still exist.',
        'BorderPulse does not sell personal information for money. Loading the Adsterra ad script lets Adsterra collect identifiers and browsing data for advertising, which California and some other states may treat as a "sale" or "sharing" of personal information. BorderPulse does not use information from clinic requests for advertising.',
        'You can ask to know, delete or correct personal information BorderPulse holds about you, and you will not be treated differently for asking. See How to make a request below.',
      ],
      es: [
        'En los últimos 12 meses, los servicios de alojamiento, analítica y publicidad pueden haber recibido direcciones IP, datos del navegador y dispositivo, páginas visitadas, acciones en el sitio y ubicaciones aproximadas deducidas de las direcciones IP. Si envías una solicitud por correo, BorderPulse recibe tus datos de contacto y la solicitud. Los usamos para responderte y, con tu consentimiento, pasar la solicitud a una clínica.',
        'Antes de la actualización del 16 de diciembre de 2026, abrir un borrador de correo para una clínica podía enviar a Umami la guía, el tipo de tratamiento, el plazo y el medio de respuesta aunque no enviaras el correo. Ese evento no incluía tu nombre, teléfono ni nota. La actualización desactivó esos eventos. Es posible que aún existan registros anteriores.',
        'BorderPulse no vende información personal a cambio de dinero. Cargar el script publicitario de Adsterra le permite a Adsterra recopilar identificadores y datos de navegación para publicidad, lo que California y otros estados pueden considerar una "venta" o un "intercambio" de información personal. BorderPulse no usa la información de las solicitudes a clínicas para publicidad.',
        'Puedes pedir conocer, borrar o corregir la información personal que BorderPulse tenga sobre ti, y no recibirás un trato distinto por pedirlo. Consulta Cómo hacer una solicitud, más abajo.',
      ],
    },
  },
  {
    id: 'do-not-sell',
    heading: { en: 'Do not sell or share my info', es: 'No vender ni compartir mis datos' },
    paragraphs: {
      en: [
        'Use the switch in this section to stop the ad script from loading on this browser. The choice is saved in this browser’s local storage, so it applies on this device and browser only, until you clear the site’s data or switch it back. Pages then show no network ad; sponsored listings, which are labeled and load no ad script, may still appear.',
        'If your browser sends a Global Privacy Control (GPC) signal, BorderPulse treats it as the same opt-out and does not load the ad script.',
      ],
      es: [
        'Usa el interruptor de esta sección para que el script publicitario no se cargue en este navegador. La elección se guarda en el almacenamiento local de este navegador, así que aplica solo en este dispositivo y navegador, hasta que borres los datos del sitio o la cambies. Las páginas ya no muestran publicidad de red; los anuncios patrocinados, que están etiquetados y no cargan ningún script publicitario, pueden seguir apareciendo.',
        'Si tu navegador envía una señal de Global Privacy Control (GPC), BorderPulse la trata como la misma elección y no carga el script publicitario.',
      ],
    },
  },
  {
    id: 'europe',
    heading: { en: 'Visitors in Europe and the UK', es: 'Visitantes en Europa y el Reino Unido' },
    paragraphs: {
      en: [
        'BorderPulse is run from the United States for people crossing the U.S.-Mexico border. In EU, EEA, UK and Swiss time zones the ad script does not load. Hosting and cookieless analytics rely on the legitimate interest in running, securing and measuring the site; clinic requests rely on your consent, which you can withdraw by email.',
        'Data may be processed in the United States and other countries where these services operate. You can ask for access, correction, deletion or a copy of your data, or object to its use, and you can complain to your local data protection authority.',
      ],
      es: [
        'BorderPulse se opera desde Estados Unidos para personas que cruzan la frontera entre EE. UU. y México. En zonas horarias de la UE, el EEE, el Reino Unido y Suiza el script publicitario no se carga. El alojamiento y la analítica sin cookies se basan en el interés legítimo de operar, proteger y medir el sitio; las solicitudes a clínicas se basan en tu consentimiento, que puedes retirar por correo.',
        'Los datos pueden procesarse en Estados Unidos y en otros países donde operan estos servicios. Puedes pedir acceso, corrección, borrado o una copia de tus datos, u oponerte a su uso, y puedes presentar una queja ante tu autoridad local de protección de datos.',
      ],
    },
  },
  {
    id: 'retention',
    heading: { en: 'How long data is kept', es: 'Cuánto tiempo se guardan los datos' },
    paragraphs: {
      en: [
        'Preferences in local storage stay on your device until you clear them. Clinic requests and other emails stay in the BorderPulse inbox until they are deleted, and you can ask for yours to be deleted at any time. Vercel, Umami, Adsterra and Stripe keep their own records under their own policies.',
      ],
      es: [
        'Las preferencias en el almacenamiento local se quedan en tu dispositivo hasta que las borres. Las solicitudes a clínicas y otros correos se quedan en la bandeja de BorderPulse hasta que se borran, y puedes pedir que se borren los tuyos en cualquier momento. Vercel, Umami, Adsterra y Stripe guardan sus propios registros según sus propias políticas.',
      ],
    },
  },
  {
    id: 'children',
    heading: { en: 'Children', es: 'Menores de edad' },
    paragraphs: {
      en: [
        'BorderPulse is a general-audience site for travelers. It is not directed to children under 13 and does not knowingly collect personal information from them. If a child under 13 sent BorderPulse a request, email hello@borderpulse.com to have it deleted.',
      ],
      es: [
        'BorderPulse es un sitio para viajeros de público general. No está dirigido a menores de 13 años y no recopila a sabiendas información personal de ellos. Si un menor de 13 años le envió una solicitud a BorderPulse, escribe a hello@borderpulse.com para que se borre.',
      ],
    },
  },
  {
    id: 'requests',
    heading: { en: 'How to make a request', es: 'Cómo hacer una solicitud' },
    paragraphs: {
      en: [
        'To ask what BorderPulse holds about you, or to correct or delete it, email hello@borderpulse.com from the address you used, or tell us the WhatsApp number you gave. This works wherever you live, including requests under California, European and UK law and the ARCO rights in Mexico. BorderPulse may ask for details to confirm the request is yours. An authorized agent can make a request for you with your written permission.',
        'BorderPulse has no user accounts. Please leave medical records, identity documents and passwords out of privacy requests. Clearing site data in your browser removes local preferences, including the saved ad opt-out. It does not erase email already sent.',
      ],
      es: [
        'Para saber qué tiene BorderPulse sobre ti, o para corregirlo o borrarlo, escribe a hello@borderpulse.com desde el correo que usaste, o indícanos el número de WhatsApp que diste. Esto aplica donde vivas, incluidas las solicitudes bajo leyes de California, Europa y el Reino Unido y los derechos ARCO en México. BorderPulse puede pedirte datos para confirmar que la solicitud es tuya. Un agente autorizado puede hacer la solicitud por ti con tu permiso por escrito.',
        'BorderPulse no tiene cuentas de usuario. No incluyas expedientes médicos, identificaciones ni contraseñas en las solicitudes de privacidad. Borrar los datos del sitio en tu navegador elimina las preferencias locales, incluida la exclusión publicitaria guardada. No elimina correos ya enviados.',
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
