// Published by the Fideicomiso on its official camera directory, reviewed
// 2026-10-13. View direction is camera orientation, not lane eligibility or
// travel direction. Playback/live status is controlled by the source.
export const CAMERA_SOURCE = 'https://www.puentesfronterizos.gob.mx/camaras-en-vivo.php';
const CAMERA_VIEWS = {
  '240202': [['IcvugJWPXz8', 'North to south view', 'Vista de norte a sur'], ['0Pg3S6s76IE', 'South to north view', 'Vista de sur a norte']],
  '240204': [['CYhISA_wFQ8', 'North to south view', 'Vista de norte a sur'], ['sOHFG6_3zAs', 'South to north view', 'Vista de sur a norte']],
  '240104': [['GC5RY3zipa4', 'North to south view', 'Vista de norte a sur'], ['KX-bm-Lhy3w', 'South to north view', 'Vista de sur a norte']],
  '240401': [['0gT7jvaLCkg', 'North to south view', 'Vista de norte a sur'], ['8u-hBawdG8c', 'South to north view', 'Vista de sur a norte']],
  '240201': [['mp3RS0y77tY', 'North view', 'Vista norte'], ['CZM5TpXLzE8', 'South view', 'Vista sur']],
};
const CALTRANS_SOURCE = 'https://cwwp2.dot.ca.gov/vm/streamlist.htm';
const EAGLE_SOURCE = 'https://www.eaglepasstx.gov/335/International-Bridge-2-Cameras';
const NOGALES_SOURCE = 'https://heroicanogales.gob.mx/webcams-garitas';
const MCALLEN_SOURCE = 'https://www.mcallen.net/bridge-cameras';
const LAREDO_SOURCE = 'https://www.cityoflaredo.com/departments/bridge-system/bridge-cameras';
// Still images the City of Laredo publishes for its four bridges, linked from
// its official bridge camera page (reviewed 2026-12-03, after the city moved
// the direct links on Dec 1). The city refreshes the files; we add a cache
// buster on each load. Bridge 3 is Colombia Solidarity, bridge 4 World Trade.
// The city labels each pair "Laredo side" and "Mexico side" (rechecked
// 2026-12-05), which is where the camera stands, not which way it looks.
const LAREDO_STILLS = { '230401': ['bridge1US', 'bridge1MEX'], '230402': ['bridge2US', 'bridge2MEX'], '230403': ['bridge3US', 'bridge3MEX'], '230404': ['bridge4US', 'bridge4Mex'] };
const LAREDO = { owner: 'City of Laredo', provider: 'City of Laredo', sourceUrl: LAREDO_SOURCE, kind: 'crossing', stills: true };
const CHIHUAHUA = { owner: 'Fideicomiso de Puentes Fronterizos de Chihuahua', provider: 'YouTube', sourceUrl: CAMERA_SOURCE, kind: 'crossing' };
const CALTRANS = { owner: 'Caltrans', provider: 'Caltrans', sourceUrl: CALTRANS_SOURCE, kind: 'approach' };
const EAGLE = { owner: 'City of Eagle Pass', provider: 'IPCamLive', sourceUrl: EAGLE_SOURCE, kind: 'crossing' };
const external = (owner, sourceUrl) => ({ owner, provider: owner, sourceUrl, kind: 'external' });
const SOURCE_BY_PORT = {
  ...Object.fromEntries(Object.keys(CAMERA_VIEWS).map(port => [port, CHIHUAHUA])),
  '250401': CALTRANS, '250601': CALTRANS,
  '230302': EAGLE,
  '260401': external('Gobierno Municipal de Nogales', NOGALES_SOURCE),
  '260402': external('Gobierno Municipal de Nogales', NOGALES_SOURCE),
  ...Object.fromEntries(Object.keys(LAREDO_STILLS).map(port => [port, LAREDO])),
  '230502': external('City of Pharr', 'https://bridge.pharr-tx.gov/'),
  // City of McAllen page (reviewed 2026-12-22): both directions at Hidalgo, northbound at
  // Anzalduas, in the city's own viewer. The viewer needs the shared login on that page, so a link.
  '230501': external('City of McAllen', MCALLEN_SOURCE),
  '230503': external('City of McAllen', MCALLEN_SOURCE),
  // City of San Luis, AZ "Border Wait Cameras" page (four live views, embeds limited to
  // the city's site, so a link).
  '260801': external('City of San Luis', 'https://sanluisaz.gov/community/residents/border_wait_cameras'),
  '260802': external('City of San Luis', 'https://sanluisaz.gov/community/residents/border_wait_cameras'),
};
const CALTRANS_VIEWS = {
  '250401': [['c214', 'I-5 · Via de San Ysidro (U.S. road)', 'I-5 · Via de San Ysidro (lado EE. UU.)', 'c214sb5viadesanysidro']],
  '250601': [['c100', 'SR-905 · Siempre Viva (U.S. road)', 'SR-905 · Siempre Viva (lado EE. UU.)', 'c100i905siemprevivat']],
};
export function cameraSourceFor(port) { return SOURCE_BY_PORT[String(port)] || null; }
export function camerasFor(port) {
  const key = String(port);
  const source = cameraSourceFor(key);
  if (!source) return [];
  if (source.kind === 'external') return [{ id: key, en: 'Open official camera source', es: 'Abrir fuente oficial de cámaras', watchUrl: source.sourceUrl, kind: 'external' }];
  if (LAREDO_STILLS[key]) return LAREDO_STILLS[key].map((file, i) => ({ id: file, en: i === 0 ? 'Laredo side' : 'Mexico side', es: i === 0 ? 'Lado de Laredo' : 'Lado de México', kind: 'crossing', imageUrl: `https://www.openlaredo.com/bridge/BridgeWebCamStills/${file}.jpg`, watchUrl: LAREDO_SOURCE }));
  if (CALTRANS_VIEWS[key]) return CALTRANS_VIEWS[key].map(([id, en, es, slug]) => ({ id, en, es, kind: 'approach', imageUrl: `https://cwwp2.dot.ca.gov/data/d11/cctv/image/${slug}/${slug}.jpg`, embedUrl: `https://cwwp2.dot.ca.gov/vm/loc/d11/${slug}.htm`, watchUrl: `https://cwwp2.dot.ca.gov/vm/loc/d11/${slug}.htm` }));
  if (key === '230302') return ['67231a475ead1', '639ba5d96b3f6', '639ba81bb4b49', '68f3f8b846277'].map((id, i) => ({ id, en: `Bridge II view ${i + 1}`, es: `Vista ${i + 1} del Puente II`, kind: 'crossing', embedUrl: `https://g1.ipcamlive.com/player/player.php?alias=${id}`, watchUrl: `https://g1.ipcamlive.com/player/player.php?alias=${id}` }));
  return (CAMERA_VIEWS[key] || []).map(([id, en, es]) => ({ id, en, es, kind: 'crossing', embedUrl: `https://www.youtube-nocookie.com/embed/${id}?rel=0`, watchUrl: `https://www.youtube.com/watch?v=${id}` }));
}
