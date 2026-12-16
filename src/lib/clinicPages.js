// Keep this small list in sync with MDX in test-clinic-request.mjs.
export const clinicPages = new Set([
  'medical-trip-to-juarez-from-el-paso',
  'viaje-medico-a-juarez-desde-el-paso',
  'dentist-in-juarez-from-el-paso-new-mexico',
  'dentista-en-juarez-desde-el-paso-nuevo-mexico',
  'pharmacy-in-juarez-from-el-paso',
  'farmacia-en-juarez-desde-el-paso',
]);

export function isClinicPath(path) {
  return clinicPages.has(path.match(/^\/blog\/([^/]+)\/?$/i)?.[1]);
}
