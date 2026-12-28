// The same conditional disclosure appears in React and the served HTML.
export function googlePrivacyNotice(lang = 'en') {
  const es = lang === 'es';
  return {
    title: es ? 'Google y tus preferencias publicitarias' : 'Google and your advertising choices',
    paragraphs: [
      es ? 'Desde el 28 de diciembre de 2026, BorderPulse muestra un anuncio de Google AdSense, con la etiqueta Publicidad, en la página principal, en las páginas de cruces sin tarjeta de negocio local y en las guías sin tarjeta que no tratan temas médicos. Nunca va arriba de la página ni junto a una tarjeta Patrocinado.' : 'Since December 28, 2026, BorderPulse shows one Google AdSense ad, labeled Advertisement, on the home page, on crossing pages without a local business card and on non-medical guides without a card. It is never at the top of a page or next to a Sponsored card.',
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
