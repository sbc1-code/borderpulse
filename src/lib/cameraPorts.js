// Ports whose crossing page has a camera block. City pages only need a yes or
// no, so they import this list instead of all of cameras.js, which keeps the
// city report inside its JavaScript budget. scripts/test-city-reports.mjs
// checks it against cameraSourceFor() for every published crossing.
const CAMERA_PORTS = new Set([
  '240202', '240204', '240104', '240401', '240201', // Juarez (Fideicomiso)
  '250401', '250601', // San Ysidro, Otay Mesa (Caltrans)
  '230302', // Eagle Pass II
  '260401', '260402', // Nogales
  '230401', '230402', '230403', '230404', // Laredo stills
  '230502', // Pharr
  '230501', '230503', // Hidalgo, Anzalduas
  '260801', '260802', // San Luis I and II
]);
export function hasCameras(port) { return CAMERA_PORTS.has(String(port)); }
