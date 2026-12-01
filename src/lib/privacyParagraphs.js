// Shared disclosure text for React and visible HTML before JavaScript.
const paragraphs = {
  "cameras": {
    "es": "El panel y algunas páginas de cruces ofrecen cámaras públicas y enlaces a fuentes oficiales. Seleccionar una vista carga un reproductor de YouTube o IPCamLive, o una imagen de Caltrans; tu navegador se conecta directamente con ese servicio. Algunos enlaces abren la página del proveedor. Sus solicitudes, el acceso y la disponibilidad de las cámaras dependen del proveedor.",
    "en": "The dashboard and some crossing pages offer public cameras and links to official sources. Selecting a view loads a YouTube or IPCamLive player, or a Caltrans image; your browser connects directly to that service. Some links open the provider’s website. Its requests, access and camera availability depend on the provider."
  },
  "publicSite": {
    "es": "Border Pulse funciona sin cuenta. Las preferencias de idioma, tema y filtros pueden guardarse en el almacenamiento local del navegador. Los tiempos de espera provienen del feed público de U.S. Customs and Border Protection.",
    "en": "Border Pulse works without an account. Language, theme, and filter preferences may be saved in your browser’s local storage. Wait times come from the public U.S. Customs and Border Protection feed."
  },
  "analytics": {
    "es": "Las vistas de página y los clics en anuncios patrocinados se miden con Umami, una analítica sin cookies. Los anuncios patrocinados son espacios de negocios locales y están marcados como tales. Border Pulse no recibe documentos de viaje ni ubicación precisa.",
    "en": "Page views and clicks on sponsored listings are measured with Umami, a cookieless analytics service. Sponsored listings are placements from local businesses and are labeled as such. Border Pulse does not receive travel documents or precise location."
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
    "es": "Border Pulse muestra anuncios de terceros para ayudar a mantener la plataforma. El panel principal, las páginas de cruces y las guías cargan el script publicitario de Adsterra; los anuncios pueden no mostrarse si el servicio o el navegador los bloquea.",
    "en": "Border Pulse displays third-party ads to help support the platform. The main dashboard, crossing pages and guides load Adsterra’s advertising script; ads may not appear if the service or browser blocks them."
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
