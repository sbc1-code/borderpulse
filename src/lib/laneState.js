// Why a lane shows no number, in the reader's language. Shared by the answer
// card and the neighbor rows so the same lane never reads two ways.
import { getPortStatus } from '../components/utils/crossingMeta.js';

export function laneReport(crossing, key) {
  const lane = crossing?.lanes?.[key];
  const status = String(lane?.status || '').trim().toLowerCase();
  return { lane, status, exists: Boolean(lane) && status !== 'n/a' && status !== '' };
}

export function missingWaitReason(crossing, key, language = 'en') {
  const es = language === 'es';
  if (getPortStatus(crossing) === 'closed') return es ? 'Cerrado' : 'Closed';
  const { lane, status } = laneReport(crossing, key);
  // CBP sends 0 open lanes with "Update Pending", so its own status is read first.
  if (status === 'update pending') return es ? 'Actualización pendiente' : 'Update pending';
  if (status === 'lanes closed' || lane?.lanes_open === 0) return es ? 'Carriles cerrados' : 'Lanes closed';
  return es ? 'Sin reporte' : 'No report';
}
