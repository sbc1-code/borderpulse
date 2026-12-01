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
  "adsterra": {
    "es": "Border Pulse muestra anuncios de terceros para ayudar a mantener la plataforma. Las páginas con espacio publicitario (inicio, cruces, reportes por ciudad, guías, mejor hora, comparar, a pie o en auto, carril rápido y el atlas) cargan el script publicitario de Adsterra, salvo cuando la página muestra un patrocinador en su lugar; los anuncios pueden no mostrarse si el servicio o el navegador los bloquea. El script no se carga cuando la zona horaria del navegador corresponde a la Unión Europea, el Espacio Económico Europeo, el Reino Unido o Suiza.",
    "en": "Border Pulse displays third-party ads to help support the platform. Pages with an ad slot (home, crossing pages, city reports, guides, best time, compare, walk or drive, lane flips and the atlas) load Adsterra’s advertising script, unless the page shows a sponsor instead; ads may not appear if the service or browser blocks them. The script is not loaded when the browser’s time zone is set to one in the European Union, the European Economic Area, the United Kingdom or Switzerland."
  },
  "adsterraData": {
    "es": "Cuando se carga el script, tu navegador se conecta directamente con Adsterra. Su aviso de privacidad indica que puede procesar datos técnicos como la dirección IP, información del navegador y dispositivo, detalles de anuncios y datos de uso. Adsterra también describe el uso de cookies y otras tecnologías; las tecnologías concretas pueden variar según el anuncio o la campaña.",
    "en": "When the script loads, your browser connects directly to Adsterra. Its privacy notice says it may process technical data such as IP address, browser and device information, ad details, and usage data. Adsterra also describes its use of cookies and other technologies; the specific technologies may vary by ad or campaign."
  },
  "adsterraChoices": {
    "es": "El sitio no incluye una opción para desactivar anuncios. La configuración del navegador o un bloqueador puede impedir que el anuncio se cargue; consulta las políticas de Adsterra para gestionar sus cookies y prácticas de datos.",
    "en": "The site does not include an ad opt-out control. Browser settings or an ad blocker may prevent the ad from loading; see Adsterra’s policies for information about its cookies and data practices."
  }
};

export function privacyParagraphs(lang = 'en') {
  return Object.fromEntries(Object.entries(paragraphs).map(([key, value]) => [key, value[lang === 'es' ? 'es' : 'en']]));
}
