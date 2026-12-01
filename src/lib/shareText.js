// The message a crossing's WhatsApp and Share buttons send: the number for
// the lane being viewed, the other lanes, and CBP's own report time, in the
// page's language. The link is appended by the share component.
//
// Returns null when the viewed lane has no reported wait, so the caller falls
// back to the plain "check the wait" text instead of sending a blank or a
// number from a different lane.
import { LOCAL_LANES, laneLabel } from './laneContext.js';
import { availableLaneWait } from './crossingAvailability.js';

export function crossingShareText(crossing, lane, language = 'en', { older = false } = {}) {
  const wait = availableLaneWait(crossing, lane);
  if (wait == null) return null;
  const es = language === 'es';
  const name = crossing?.name || '';
  const head = es
    ? `${name}: ${wait} min, ${laneLabel(lane, 'es')}.`
    : `${name}: ${wait} min, ${laneLabel(lane, 'en')}.`;
  const others = LOCAL_LANES
    .filter((item) => item.key !== lane)
    .map((item) => ({ label: es ? item.es : item.en, wait: availableLaneWait(crossing, item.key) }))
    .filter((item) => item.wait != null)
    .map((item) => `${item.label} ${item.wait}`);
  const clock = crossing?.lanes?.[lane]?.update_time;
  const lines = [head];
  if (others.length) lines.push(`${others.join(' · ')} (min)`);
  if (typeof clock === 'string' && clock.trim()) {
    const stamp = `${es ? 'Reporte CBP' : 'CBP reported'}: ${clock.trim()}`;
    lines.push(older ? `${stamp} (${es ? 'reporte anterior' : 'older report'})` : stamp);
  }
  return lines.join('\n');
}
