// Wait-time alerts: shared rules for the crossing-page card, the dispatch
// function (api/alerts.js) and the collector step that finds alert events
// (scripts/alert-events.mjs). Plain JS with no path aliases so Node can import
// it from scripts and the Vercel function.
//
// An alert fires when a lane's CBP-reported northbound wait crosses from above
// the chosen threshold to at or below it between two readings. Already being
// under the threshold when someone signs up is shown on the page, not sent.
// Going back above and dropping again fires again; nothing else re-arms it.

export const ALERT_THRESHOLDS = [10, 15, 20, 30, 45, 60];
export const DEFAULT_THRESHOLD = 20;
export const ALERT_LANES = ['passenger_standard', 'passenger_ready', 'passenger_sentri', 'pedestrian_standard'];
// An in-browser watch ends on its own so a forgotten tab does not notify a day later.
export const TAB_WATCH_HOURS = 12;
export const TAB_WATCH_KEY = 'borderPulse_waitAlerts';
export const SERVER_ALERTS_KEY = 'borderPulse_serverAlerts';

export function isAlertThreshold(value) {
  return ALERT_THRESHOLDS.includes(Number(value));
}

export function isAlertLane(value) {
  return ALERT_LANES.includes(value);
}

export function isPortNumber(value) {
  return typeof value === 'string' && /^\d{6}$/.test(value);
}

// Minutes CBP reports for one lane, or null when the lane is not reporting a
// number (N/A, closed, update pending). Never falls back to another lane.
export function laneWaitMinutes(crossing, lane) {
  const data = crossing?.lanes?.[lane];
  if (!data || data.status === 'Update Pending') return null;
  const value = data.delay_minutes;
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null;
}

export function crossedBelow(previous, current, threshold) {
  return previous != null && current != null && previous > threshold && current <= threshold;
}

// Thresholds a drop from `previous` to `current` passes through.
export function crossedThresholds(previous, current, thresholds = ALERT_THRESHOLDS) {
  return thresholds.filter((t) => crossedBelow(previous, current, t));
}

// Every (port, lane) that dropped through at least one alert threshold between
// two crossings.json payloads. Ports or lanes missing from either side are
// skipped: a lane that stops reporting is not a drop.
export function alertEvents(previousPayload, currentPayload) {
  const before = new Map((previousPayload?.crossings || []).map((c) => [String(c.port_number), c]));
  const events = [];
  for (const crossing of currentPayload?.crossings || []) {
    const port = String(crossing.port_number);
    const prev = before.get(port);
    if (!isPortNumber(port) || !prev) continue;
    for (const lane of ALERT_LANES) {
      const from = laneWaitMinutes(prev, lane);
      const to = laneWaitMinutes(crossing, lane);
      const thresholds = crossedThresholds(from, to);
      if (thresholds.length) events.push({ port, lane, from, to, thresholds });
    }
  }
  return events;
}

// --- In-browser watches (localStorage; saved JSON is untrusted) ---

export function cleanTabWatches(value, now = Date.now()) {
  if (!Array.isArray(value)) return [];
  const maxAge = TAB_WATCH_HOURS * 3600_000;
  const seen = new Set();
  return value.filter((w) => {
    if (!w || !isPortNumber(w.port) || !isAlertLane(w.lane) || !isAlertThreshold(w.threshold)) return false;
    if (typeof w.createdAt !== 'number' || w.createdAt > now + 60_000 || now - w.createdAt > maxAge) return false;
    const key = `${w.port}:${w.lane}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  }).map(({ port, lane, threshold, createdAt, last }) => ({
    port, lane, threshold: Number(threshold), createdAt,
    last: typeof last === 'number' && last >= 0 ? last : null,
  }));
}

export function parseTabWatches(raw, now = Date.now()) {
  try { return cleanTabWatches(JSON.parse(raw || '[]'), now); }
  catch { return []; }
}

// Server alerts this browser created (push or email). Only the opaque
// unsubscribe token and display fields are kept, never the email address.
export function cleanServerAlerts(value) {
  if (!Array.isArray(value)) return [];
  return value.filter((a) => a && isPortNumber(a.port) && isAlertLane(a.lane) && isAlertThreshold(a.threshold)
    && (a.method === 'push' || a.method === 'email') && typeof a.token === 'string' && a.token.length < 600)
    .map(({ port, lane, threshold, method, token, pending }) => ({ port, lane, threshold: Number(threshold), method, token, pending: pending === true }))
    .slice(0, 20);
}

export function parseServerAlerts(raw) {
  try { return cleanServerAlerts(JSON.parse(raw || '[]')); }
  catch { return []; }
}

// --- Messages, shared by the in-browser notice, push and email ---

const LANE_NAMES = {
  passenger_standard: { en: 'standard car lane', es: 'carril de auto estándar' },
  passenger_ready: { en: 'Ready Lane', es: 'Ready Lane' },
  passenger_sentri: { en: 'SENTRI lane', es: 'carril SENTRI' },
  pedestrian_standard: { en: 'pedestrian line', es: 'fila peatonal' },
};

export function alertLaneName(lane, lang = 'en') {
  const names = LANE_NAMES[lane] || LANE_NAMES.passenger_standard;
  return lang === 'es' ? names.es : names.en;
}

export function alertMessage({ name, lane, threshold, minutes, lang = 'en' }) {
  const laneName = alertLaneName(lane, lang);
  if (lang === 'es') {
    return {
      title: `${name}: ${minutes} min`,
      body: `CBP reporta ${minutes} min en el ${laneName} hacia EE.UU., a o por debajo de tu alerta de ${threshold} min.`,
    };
  }
  return {
    title: `${name}: ${minutes} min`,
    body: `CBP reports ${minutes} min for the northbound ${laneName}, at or under your ${threshold}-minute alert.`,
  };
}

export function crossingPath(slug, lang = 'en', lane = 'passenger_standard') {
  const base = `/${lang === 'es' ? 'cruce' : 'crossing'}/${slug}/`;
  return lane === 'passenger_standard' ? base : `${base}?lane=${encodeURIComponent(lane)}`;
}

export function isValidEmail(value) {
  if (typeof value !== 'string') return false;
  const email = value.trim();
  return email.length >= 6 && email.length <= 254 && /^[^\s@<>()",;:]+@[^\s@<>()",;:]+\.[a-z]{2,}$/i.test(email);
}
