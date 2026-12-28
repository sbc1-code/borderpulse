// The same conditional disclosure appears in React and the served HTML.
export function googlePrivacyNotice(lang = 'en') {
  const es = lang === 'es';
  return {
    title: es ? 'Google y tus preferencias publicitarias' : 'Google and your advertising choices',
    paragraphs: [
      es ? 'Desde el 28 de diciembre de 2026, BorderPulse muestra anuncios de Google AdSense en las páginas que no tienen una tarjeta de negocio local: la página principal, los cruces, las guías, las páginas de mejor hora y las de ciudades. Google elige los anuncios y, en algunas páginas, dónde aparecen, incluso arriba de la página.' : 'Since December 28, 2026, BorderPulse shows Google AdSense ads on pages without a local business card: the home page, crossing pages, guides, best-time pages and city pages. Google picks the ads and, on some pages, where they appear, including at the top of a page.',
      es ? 'Google y otros proveedores de publicidad pueden usar cookies para publicar anuncios basados en tus visitas anteriores a este sitio u otros sitios web. Las cookies publicitarias de Google permiten a Google y a sus socios publicar anuncios basados en esas visitas.' : 'Google and other advertising providers may use cookies to serve ads based on your prior visits to this or other websites. Google’s advertising cookies enable Google and its partners to serve ads based on those visits.',
      es ? 'Puedes gestionar o desactivar la publicidad personalizada de Google en Mi centro de anuncios y consultar las opciones de otros proveedores en aboutads.info. Estas opciones afectan la personalización; no eliminan todos los anuncios. La opción No vender ni compartir mis datos de esta página, o una señal de Global Privacy Control, evita que el código de anuncios de Google se cargue en ese navegador.' : 'You can manage or turn off Google’s personalized advertising in My Ad Center and find choices for other providers at aboutads.info. These choices affect personalization; they do not remove all ads. The Do not sell or share my info switch on this page, or a Global Privacy Control signal, keeps the Google ad script from loading in that browser.',
    ],
    links: [
      { href: 'https://myadcenter.google.com/', label: es ? 'Mi centro de anuncios de Google' : 'Google My Ad Center' },
      { href: 'https://policies.google.com/technologies/ads', label: es ? 'Cómo usa Google los datos publicitarios' : 'How Google uses advertising data' },
      { href: 'https://optout.aboutads.info/', label: es ? 'Opciones de otros proveedores' : 'Choices for other providers' },
    ],
  };
}
