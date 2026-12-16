// Keep the same destinations in the initial HTML and interactive directory.
// The city reports compare lanes, while the guides group camera views.
export function waitComparison(id, lang) {
  const es = lang === 'es';
  if (id === 'tijuana') return es ? 'Otay y San Ysidro' : 'Otay Mesa and San Ysidro';
  if (id === 'nogales') return es ? 'DeConcini, Mariposa y Morley' : 'DeConcini, Mariposa and Morley';
  return null;
}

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
