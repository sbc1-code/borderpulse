// Keep camera links consistent between the city pages and home directory.
export function bridgeCameraGuide(id, lang) {
  const es = lang === 'es';
  if (id === 'nuevo-laredo') return {
    href: es ? '/blog/camaras-puentes-laredo/' : '/blog/laredo-bridge-cameras/',
    label: es ? 'Cámaras de los 4 puentes de Laredo' : 'Laredo bridge cameras (all 4 bridges)',
  };
  if (id === 'piedras-negras') return {
    href: es ? '/blog/camaras-puente-2-eagle-pass-piedras-negras/' : '/blog/eagle-pass-bridge-cameras/',
    label: es ? 'Cámaras de Eagle Pass (Puente 2)' : 'Eagle Pass bridge cameras (Bridge 2)',
  };
  return null;
}
