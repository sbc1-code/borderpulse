// Server side of wait alerts: signup, email confirmation, unsubscribe and
// dispatch. Storage, mail and push are injected so tests run without network.
// The Vercel entry point is api/alerts.js.
//
// Records live in a private Vercel Blob store. The path carries what dispatch
// needs to match (port, lane, threshold), so one list call per collector run
// finds every match without reading unrelated records:
//   alerts/v1/a/<port>/<lane>/<threshold>/<id>.json   active
//   alerts/v1/p/<port>/<lane>/<threshold>/<id>.json   email waiting for confirmation
//   alerts/v1/rl/<email hash>/<yyyymmdd>-<id>         confirmation emails sent per day
//   alerts/v1/mail/<yyyymmdd>-<id>                     every email sent, for the daily cap
// A record holds the minimum: method, language, port, lane, threshold, the
// email address or the browser's push address, and timestamps.
import crypto from 'node:crypto';
import {
  ALERT_LANES, alertLaneName, alertMessage, crossingPath, isAlertLane, isAlertThreshold, isPortNumber, isValidEmail,
} from '../../../src/lib/waitAlerts.js';
import { buildSlugMap } from '../../../src/lib/slugs.js';
import { crossingDisplayName } from '../../../src/lib/crossingNames.js';
import { validPushSubscription } from './webpush.mjs';

export const PREFIX = 'alerts/v1';
export const MAX_CONFIRMATIONS_PER_DAY = 3;
export const PENDING_TTL_MS = 48 * 3600_000;
export const MAX_SENDS_PER_RUN = 300;
// A lane that hovers around a threshold would otherwise notify every 15 minutes.
// Email follows docs/CROSSING-FEATURES.md: at most one per alert per day.
export const ALERT_COOLDOWN_MS = 3 * 3600_000;
export const EMAIL_COOLDOWN_MS = 24 * 3600_000;
// Stays under the free email tier (100 a day on Resend's free plan): sending
// stops for the day at the cap instead of running into paid overages.
export const DEFAULT_EMAIL_DAILY_CAP = 90;
const SITE = 'https://borderpulse.com';

// --- Configuration ---------------------------------------------------------

export function alertConfig(env = process.env) {
  const storage = Boolean(env.BLOB_READ_WRITE_TOKEN || (env.BLOB_STORE_ID && env.VERCEL_OIDC_TOKEN));
  const secret = typeof env.ALERTS_SECRET === 'string' && env.ALERTS_SECRET.length >= 32;
  const push = storage && secret && Boolean(env.VAPID_PUBLIC_KEY && env.VAPID_PRIVATE_KEY);
  const email = storage && secret && Boolean(env.RESEND_API_KEY && env.ALERTS_FROM_EMAIL);
  return {
    push, email,
    vapidPublicKey: push ? env.VAPID_PUBLIC_KEY : null,
  };
}

// --- Tokens: the path, signed, so links work without a lookup -------------

function sign(secret, pathname) {
  return crypto.createHmac('sha256', secret).update(`alert:${pathname}`).digest().subarray(0, 18).toString('base64url');
}

export function makeToken(secret, pathname) {
  return `${Buffer.from(pathname).toString('base64url')}.${sign(secret, pathname)}`;
}

export function readToken(secret, token) {
  if (typeof token !== 'string' || token.length > 600) return null;
  const [encoded, mac] = token.split('.');
  if (!encoded || !mac) return null;
  let pathname;
  try { pathname = Buffer.from(encoded, 'base64url').toString('utf8'); } catch { return null; }
  const parsed = parsePath(pathname);
  if (!parsed) return null;
  const expected = Buffer.from(sign(secret, pathname));
  const given = Buffer.from(mac);
  if (expected.length !== given.length || !crypto.timingSafeEqual(expected, given)) return null;
  return parsed;
}

const PATH_RE = /^alerts\/v1\/(a|p)\/(\d{6})\/([a-z_]+)\/(\d{1,3})\/([A-Za-z0-9_-]{16,40})\.json$/;

export function parsePath(pathname) {
  const m = PATH_RE.exec(String(pathname));
  if (!m) return null;
  const [, state, port, lane, threshold, id] = m;
  if (!isAlertLane(lane) || !isAlertThreshold(threshold)) return null;
  return { state, port, lane, threshold: Number(threshold), id, pathname };
}

export function recordPath(state, { port, lane, threshold, id }) {
  return `${PREFIX}/${state}/${port}/${lane}/${threshold}/${id}.json`;
}

function newId() {
  return crypto.randomBytes(16).toString('base64url');
}

function emailHash(secret, email) {
  return crypto.createHmac('sha256', secret).update(`email:${email.trim().toLowerCase()}`).digest('hex').slice(0, 24);
}

function utcDay(now) {
  return new Date(now).toISOString().slice(0, 10).replace(/-/g, '');
}

export function emailDailyCap(env = process.env) {
  const n = Number(env.ALERTS_EMAIL_DAILY_CAP);
  return env.ALERTS_EMAIL_DAILY_CAP != null && env.ALERTS_EMAIL_DAILY_CAP !== '' && Number.isFinite(n) && n >= 0 ? Math.floor(n) : DEFAULT_EMAIL_DAILY_CAP;
}

async function emailsSentToday(store, now) {
  return (await store.list(`${PREFIX}/mail/${utcDay(now)}-`)).length;
}

async function noteEmailSent(store, now) {
  await store.put(`${PREFIX}/mail/${utcDay(now)}-${newId()}`, { at: new Date(now).toISOString() });
}

// --- Crossing lookup (names come from public data, never from the request) -

export async function loadCrossingIndex({ fetchImpl = fetch } = {}) {
  const res = await fetchImpl('https://raw.githubusercontent.com/sbc1-code/borderpulse/main/public/data/crossings.json', { signal: AbortSignal.timeout(5_000) });
  if (!res.ok) throw new Error(`crossings.json returned ${res.status}`);
  const { crossings = [] } = await res.json();
  const { portToSlug } = buildSlugMap(crossings);
  const index = {};
  for (const c of crossings) {
    const port = String(c.port_number);
    if (!portToSlug[port]) continue;
    index[port] = { slug: portToSlug[port], name: { en: crossingDisplayName(c, 'en'), es: crossingDisplayName(c, 'es') } };
  }
  return index;
}

// --- Signup ----------------------------------------------------------------

export function validateSignup(body) {
  const b = body && typeof body === 'object' ? body : {};
  const errors = [];
  const method = b.method === 'push' || b.method === 'email' ? b.method : null;
  if (!method) errors.push('method');
  if (!isPortNumber(b.port)) errors.push('port');
  if (!isAlertLane(b.lane)) errors.push('lane');
  if (!isAlertThreshold(b.threshold)) errors.push('threshold');
  const lang = b.lang === 'es' ? 'es' : 'en';
  let email = null;
  let subscription = null;
  if (method === 'email') {
    if (!isValidEmail(b.email)) errors.push('email');
    else email = b.email.trim();
    if (b.consent !== true) errors.push('consent');
  }
  if (method === 'push') {
    subscription = validPushSubscription(b.subscription);
    if (!subscription) errors.push('subscription');
  }
  // Honeypot: people never see this field.
  const spam = typeof b.website === 'string' && b.website.trim() !== '';
  return {
    ok: errors.length === 0, errors, spam,
    value: { method, port: b.port, lane: b.lane, threshold: Number(b.threshold), lang, email, subscription },
  };
}

export async function subscribe(body, { env = process.env, store, mailer, crossings, now = Date.now(), origin = SITE }) {
  const cfg = alertConfig(env);
  const check = validateSignup(body);
  if (!check.ok) return { status: 400, body: { ok: false, errors: check.errors } };
  const v = check.value;
  if ((v.method === 'push' && !cfg.push) || (v.method === 'email' && !cfg.email)) {
    return { status: 503, body: { ok: false, errors: ['unavailable'] } };
  }
  const crossing = crossings[v.port];
  if (!crossing) return { status: 400, body: { ok: false, errors: ['port'] } };
  // Pretend success for the honeypot so bots learn nothing.
  if (check.spam) return { status: 200, body: { ok: true, pending: v.method === 'email' } };

  const id = newId();
  const key = { port: v.port, lane: v.lane, threshold: v.threshold, id };
  const record = {
    v: 1, method: v.method, lang: v.lang, port: v.port, lane: v.lane, threshold: v.threshold,
    createdAt: new Date(now).toISOString(),
  };

  if (v.method === 'push') {
    const pathname = recordPath('a', key);
    await store.put(pathname, { ...record, subscription: v.subscription, confirmedAt: record.createdAt });
    return { status: 200, body: { ok: true, pending: false, token: makeToken(env.ALERTS_SECRET, pathname) } };
  }

  // Email: double opt-in, at most a few confirmation emails per address per day.
  const hash = emailHash(env.ALERTS_SECRET, v.email);
  const day = utcDay(now);
  const sentToday = await store.list(`${PREFIX}/rl/${hash}/${day}-`);
  const pathname = recordPath('p', key);
  const token = makeToken(env.ALERTS_SECRET, pathname);
  if (sentToday.length >= MAX_CONFIRMATIONS_PER_DAY) {
    // Same answer as success: the form never reveals whether an address is known.
    return { status: 200, body: { ok: true, pending: true, limited: true } };
  }
  if (await emailsSentToday(store, now) >= emailDailyCap(env)) {
    return { status: 503, body: { ok: false, errors: ['busy'] } };
  }
  await store.put(pathname, { ...record, email: v.email });
  await store.put(`${PREFIX}/rl/${hash}/${day}-${id}`, { at: record.createdAt });
  await mailer.send(confirmationEmail({
    to: v.email, lang: v.lang, lane: v.lane, threshold: v.threshold,
    name: crossing.name[v.lang], slug: crossing.slug,
    confirmUrl: `${origin}/api/alerts?action=confirm&t=${encodeURIComponent(token)}&lang=${v.lang}`,
    unsubscribeUrl: `${origin}/api/alerts?action=unsubscribe&t=${encodeURIComponent(token)}&lang=${v.lang}`,
  }, env));
  await noteEmailSent(store, now);
  return { status: 200, body: { ok: true, pending: true, token } };
}

// --- Confirm and unsubscribe -------------------------------------------------

export async function confirm(token, { env = process.env, store, now = Date.now() }) {
  const parsed = readToken(env.ALERTS_SECRET, token);
  if (!parsed) return { ok: false, reason: 'invalid' };
  const activePath = recordPath('a', parsed);
  if (parsed.state === 'a') return { ok: true, already: true, token: makeToken(env.ALERTS_SECRET, activePath), lang: null };
  const record = await store.get(parsed.pathname);
  if (!record) {
    const active = await store.get(activePath);
    if (active) return { ok: true, already: true, token: makeToken(env.ALERTS_SECRET, activePath), lang: active.lang };
    return { ok: false, reason: 'expired' };
  }
  if (now - new Date(record.createdAt).getTime() > PENDING_TTL_MS) {
    await store.del([parsed.pathname]);
    return { ok: false, reason: 'expired' };
  }
  await store.put(activePath, { ...record, confirmedAt: new Date(now).toISOString() });
  await store.del([parsed.pathname]);
  return { ok: true, already: false, token: makeToken(env.ALERTS_SECRET, activePath), lang: record.lang, record };
}

export async function unsubscribe(token, { env = process.env, store }) {
  const parsed = readToken(env.ALERTS_SECRET, token);
  if (!parsed) return { ok: false, reason: 'invalid' };
  await store.del([recordPath('a', parsed), recordPath('p', parsed)]);
  return { ok: true, port: parsed.port, lane: parsed.lane, threshold: parsed.threshold };
}

// --- Dispatch ----------------------------------------------------------------

export function validateEvents(value) {
  if (!Array.isArray(value)) return [];
  return value.filter((e) => e && isPortNumber(e.port) && isAlertLane(e.lane)
    && Number.isFinite(e.to) && e.to >= 0 && Array.isArray(e.thresholds) && e.thresholds.every(isAlertThreshold)
    && typeof e.slug === 'string' && /^[a-z0-9-]{2,90}$/.test(e.slug)
    && e.name && typeof e.name.en === 'string' && typeof e.name.es === 'string')
    .slice(0, ALERT_LANES.length * 60);
}

export async function dispatch(events, { env = process.env, store, mailer, pusher, now = Date.now(), origin = SITE }) {
  const counts = { events: events.length, matched: 0, push: 0, email: 0, removed: 0, failed: 0, skipped: 0, cooling: 0, capped: 0 };
  let emailsLeft = null;
  const cfg = alertConfig(env);
  if (events.length && (cfg.push || cfg.email)) {
    const wanted = new Map();
    for (const e of events) for (const t of e.thresholds) wanted.set(`${e.port}/${e.lane}/${t}`, e);
    const paths = await store.list(`${PREFIX}/a/`);
    const matches = paths.map(parsePath).filter((p) => p && wanted.has(`${p.port}/${p.lane}/${p.threshold}`));
    counts.matched = matches.length;
    for (const match of matches) {
      if (counts.push + counts.email + counts.failed >= MAX_SENDS_PER_RUN) { counts.skipped += 1; continue; }
      const event = wanted.get(`${match.port}/${match.lane}/${match.threshold}`);
      try {
        const record = await store.get(match.pathname);
        if (!record) continue;
        const cooldown = record.method === 'email' ? EMAIL_COOLDOWN_MS : ALERT_COOLDOWN_MS;
        if (record.lastSentAt && now - new Date(record.lastSentAt).getTime() < cooldown) { counts.cooling += 1; continue; }
        const lang = record.lang === 'es' ? 'es' : 'en';
        const msg = alertMessage({ name: event.name[lang], lane: match.lane, threshold: match.threshold, minutes: event.to, lang });
        const pageUrl = `${origin}${crossingPath(event.slug, lang, match.lane)}`;
        const token = makeToken(env.ALERTS_SECRET, match.pathname);
        if (record.method === 'push' && cfg.push && record.subscription) {
          const result = await pusher.send(record.subscription, { ...msg, url: pageUrl, tag: `bp-${match.port}-${match.lane}` });
          if (result.gone) { await store.del([match.pathname]); counts.removed += 1; }
          else if (result.ok) { counts.push += 1; await store.put(match.pathname, { ...record, lastSentAt: new Date(now).toISOString() }); }
          else counts.failed += 1;
        } else if (record.method === 'email' && cfg.email && record.email) {
          if (emailsLeft === null) emailsLeft = emailDailyCap(env) - await emailsSentToday(store, now);
          if (emailsLeft <= 0) { counts.capped += 1; continue; }
          await mailer.send(alertEmail({
            to: record.email, lang, msg, pageUrl,
            unsubscribeUrl: `${origin}/api/alerts?action=unsubscribe&t=${encodeURIComponent(token)}&lang=${lang}`,
          }, env));
          counts.email += 1;
          emailsLeft -= 1;
          await noteEmailSent(store, now);
          await store.put(match.pathname, { ...record, lastSentAt: new Date(now).toISOString() });
        }
      } catch (error) {
        counts.failed += 1;
        console.error('[alerts] send failed', match.port, match.lane, error?.message);
      }
    }
  }
  return counts;
}

// Daily housekeeping: unconfirmed signups expire, rate-limit markers age out.
export async function cleanup({ store, now = Date.now() }) {
  const pending = await store.listDetailed(`${PREFIX}/p/`);
  const stale = pending.filter((b) => now - new Date(b.uploadedAt).getTime() > PENDING_TTL_MS).map((b) => b.pathname);
  const today = utcDay(now);
  const yesterday = utcDay(now - 86400_000);
  const markers = [...await store.list(`${PREFIX}/rl/`), ...await store.list(`${PREFIX}/mail/`)].filter((p) => {
    const day = p.split('/').pop().slice(0, 8);
    return day !== today && day !== yesterday;
  });
  const remove = [...stale, ...markers];
  for (let i = 0; i < remove.length; i += 100) await store.del(remove.slice(i, i + 100));
  return { pendingRemoved: stale.length, markersRemoved: markers.length };
}

// --- Email bodies --------------------------------------------------------------

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function footer(lang, env) {
  const address = typeof env.ALERTS_POSTAL_ADDRESS === 'string' && env.ALERTS_POSTAL_ADDRESS.trim() ? env.ALERTS_POSTAL_ADDRESS.trim() : '';
  const lines = [
    lang === 'es'
      ? 'Border Pulse · borderpulse.com · Tiempos de espera reportados por U.S. Customs and Border Protection.'
      : 'Border Pulse · borderpulse.com · Wait times as reported by U.S. Customs and Border Protection.',
  ];
  if (address) lines.push(address);
  return lines;
}

function htmlBody(paragraphs, { button, unsubscribeUrl, unsubscribeLabel, footerLines }) {
  const p = paragraphs.map((t) => `<p style="margin:0 0 14px;font-size:15px;line-height:1.5;color:#0f172a">${escapeHtml(t)}</p>`).join('');
  const btn = button ? `<p style="margin:18px 0"><a href="${escapeHtml(button.url)}" style="display:inline-block;background:#047857;color:#ffffff;text-decoration:none;font-weight:600;padding:10px 16px;border-radius:6px">${escapeHtml(button.label)}</a></p>` : '';
  const unsub = unsubscribeUrl ? `<p style="margin:16px 0 0;font-size:12px;color:#64748b"><a href="${escapeHtml(unsubscribeUrl)}" style="color:#64748b">${escapeHtml(unsubscribeLabel)}</a></p>` : '';
  const foot = footerLines.map((l) => `<p style="margin:6px 0 0;font-size:12px;color:#64748b">${escapeHtml(l)}</p>`).join('');
  return `<!doctype html><html><body style="margin:0;padding:24px;background:#f8fafc;font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif"><div style="max-width:520px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:8px;padding:20px">${p}${btn}${unsub}${foot}</div></body></html>`;
}

export function confirmationEmail({ to, lang, lane, threshold, name, confirmUrl, unsubscribeUrl }, env = process.env) {
  const es = lang === 'es';
  const laneName = alertLaneName(lane, lang);
  const subject = es ? 'Confirma tu alerta de Border Pulse' : 'Confirm your Border Pulse wait alert';
  const paragraphs = es
    ? [
        `Confirma para recibir un correo cuando CBP reporte ${threshold} minutos o menos en el ${laneName} de ${name}, hacia EE.UU.`,
        'Si no pediste esta alerta, ignora este correo y no recibirás más.',
      ]
    : [
        `Confirm to get an email when CBP reports ${threshold} minutes or less for the northbound ${laneName} at ${name}.`,
        'If you did not ask for this alert, ignore this email and no more will be sent.',
      ];
  const label = es ? 'Confirmar alerta' : 'Confirm alert';
  const footerLines = footer(lang, env);
  return {
    to, subject,
    text: [paragraphs[0], '', `${label}: ${confirmUrl}`, '', paragraphs[1], '', ...footerLines].join('\n'),
    html: htmlBody(paragraphs, { button: { url: confirmUrl, label }, footerLines, unsubscribeUrl: null }),
    unsubscribeUrl,
  };
}

export function alertEmail({ to, lang, msg, pageUrl, unsubscribeUrl }, env = process.env) {
  const es = lang === 'es';
  const paragraphs = [
    msg.body,
    es ? 'El reporte puede cambiar en minutos. Revisa el dato en vivo antes de salir.' : 'Reports can change within minutes. Check the live reading before you leave.',
  ];
  const label = es ? 'Ver la espera en vivo' : 'See the live wait';
  const unsubscribeLabel = es ? 'Cancelar esta alerta' : 'Stop this alert';
  const footerLines = footer(lang, env);
  return {
    to, subject: msg.title,
    text: [...paragraphs, '', `${label}: ${pageUrl}`, '', `${unsubscribeLabel}: ${unsubscribeUrl}`, '', ...footerLines].join('\n'),
    html: htmlBody(paragraphs, { button: { url: pageUrl, label }, unsubscribeUrl, unsubscribeLabel, footerLines }),
    unsubscribeUrl,
  };
}
