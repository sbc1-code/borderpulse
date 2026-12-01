// Wait-alert endpoint. One function, routed by ?action=:
//   GET  config       which alert methods are switched on (no secrets)
//   POST subscribe    save a push alert, or start an email alert (double opt-in)
//   GET  confirm      page with a Confirm button (link scanners never confirm)
//   POST confirm      activate the email alert
//   GET  unsubscribe  page with a Stop button
//   POST unsubscribe  stop it (form, the alert card, or a mail app's one-click)
//   POST dispatch     called by the 15-minute collector with a GitHub OIDC token
// Push and email stay off until their environment variables exist; see
// docs/WAIT-ALERTS.md. Logic lives in scripts/lib/alerts/.
import { alertLaneName, crossingPath } from '../src/lib/waitAlerts.js';
import {
  alertConfig, cleanup, confirm, dispatch, loadCrossingIndex, readToken, subscribe, unsubscribe, validateEvents,
} from '../scripts/lib/alerts/service.mjs';
import { blobStore } from '../scripts/lib/alerts/blob-store.mjs';
import { resendMailer } from '../scripts/lib/alerts/mailer.mjs';
import { sendPush } from '../scripts/lib/alerts/webpush.mjs';
import { verifyGithubToken } from '../scripts/lib/alerts/github-oidc.mjs';
import { umamiEvent } from '../scripts/lib/alerts/umami.mjs';

export const config = { maxDuration: 120 };

const ALLOWED_ORIGINS = new Set(['https://borderpulse.com', 'https://www.borderpulse.com']);
let crossingCache = { at: 0, index: null };

async function crossings() {
  if (crossingCache.index && Date.now() - crossingCache.at < 600_000) return crossingCache.index;
  crossingCache = { at: Date.now(), index: await loadCrossingIndex() };
  return crossingCache.index;
}

function json(res, status, body) {
  res.status(status);
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function page(res, status, lang, { title, paragraphs = [], form = null, link = null }) {
  const es = lang === 'es';
  const body = paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join('');
  const formHtml = form
    ? `<form method="post" action="${escapeHtml(form.action)}"><input type="hidden" name="t" value="${escapeHtml(form.token)}"><button type="submit">${escapeHtml(form.label)}</button></form>`
    : '';
  const linkHtml = link ? `<p><a href="${escapeHtml(link.href)}">${escapeHtml(link.label)}</a></p>` : '';
  res.status(status);
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.end(`<!doctype html><html lang="${es ? 'es' : 'en'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>${escapeHtml(title)} · Border Pulse</title><style>body{margin:0;background:#f8fafc;color:#0f172a;font:16px/1.5 -apple-system,Segoe UI,Roboto,Arial,sans-serif}main{max-width:480px;margin:48px auto;padding:24px;background:#fff;border:1px solid #e2e8f0;border-radius:10px}h1{font-size:20px;margin:0 0 12px}button{background:#047857;color:#fff;border:0;border-radius:6px;padding:10px 16px;font-size:15px;font-weight:600;cursor:pointer}a{color:#047857}.brand{font-size:13px;color:#64748b;margin-top:20px}</style></head><body><main><h1>${escapeHtml(title)}</h1>${body}${formHtml}${linkHtml}<p class="brand"><a href="https://borderpulse.com/${es ? 'es/' : ''}">Border Pulse</a></p></main></body></html>`);
}

function langOf(req) {
  return req.query?.lang === 'es' ? 'es' : 'en';
}

function tokenOf(req) {
  const fromBody = req.body && typeof req.body === 'object' ? req.body.t || req.body.token : null;
  return typeof fromBody === 'string' ? fromBody : (typeof req.query?.t === 'string' ? req.query.t : null);
}

function describe(parsed, index, lang) {
  const crossing = index?.[parsed.port];
  const name = crossing ? crossing.name[lang] : parsed.port;
  const lane = alertLaneName(parsed.lane, lang);
  return {
    sentence: lang === 'es'
      ? `${name}, ${lane} hacia EE.UU., ${parsed.threshold} min o menos.`
      : `${name}, northbound ${lane}, ${parsed.threshold} min or less.`,
    href: crossing ? `https://borderpulse.com${crossingPath(crossing.slug, lang, parsed.lane)}` : 'https://borderpulse.com/',
  };
}

async function handleConfirm(req, res, env) {
  const lang = langOf(req);
  const token = tokenOf(req);
  const es = lang === 'es';
  const parsed = readToken(env.ALERTS_SECRET || '', token);
  if (!parsed) {
    return page(res, 400, lang, { title: es ? 'Enlace no válido' : 'Link not valid', paragraphs: [es ? 'Este enlace no es válido. Puedes crear una alerta nueva desde la página del cruce.' : 'This link is not valid. You can set a new alert from the crossing page.'] });
  }
  const index = await crossings().catch(() => null);
  const info = describe(parsed, index, lang);
  if (req.method === 'GET') {
    return page(res, 200, lang, {
      title: es ? 'Confirma tu alerta' : 'Confirm your alert',
      paragraphs: [info.sentence],
      form: { action: `/api/alerts?action=confirm&lang=${lang}`, token, label: es ? 'Confirmar alerta' : 'Confirm alert' },
    });
  }
  const result = await confirm(token, { env, store: blobStore() });
  if (!result.ok) {
    return page(res, 410, lang, { title: es ? 'Este enlace venció' : 'This link expired', paragraphs: [es ? 'Las confirmaciones vencen a las 48 horas. Crea la alerta otra vez desde la página del cruce.' : 'Confirmation links expire after 48 hours. Set the alert again from the crossing page.'], link: { href: info.href, label: es ? 'Ir al cruce' : 'Go to the crossing' } });
  }
  if (!result.already) await umamiEvent('wait-alert-confirmed', { method: 'email', lane: parsed.lane, threshold: parsed.threshold });
  return page(res, 200, lang, {
    title: es ? 'Alerta confirmada' : 'Alert confirmed',
    paragraphs: [
      info.sentence,
      es ? 'Te escribiremos cuando CBP reporte una espera que baje a ese nivel. Cada correo trae un enlace para cancelar.' : 'You will get an email when CBP reports a wait that drops to that level. Every email has a link to stop it.',
    ],
    link: { href: info.href, label: es ? 'Ver la espera en vivo' : 'See the live wait' },
  });
}

async function handleUnsubscribe(req, res, env) {
  const lang = langOf(req);
  const es = lang === 'es';
  const token = tokenOf(req);
  const wantsJson = (req.headers['content-type'] || '').includes('application/json');
  if (!readToken(env.ALERTS_SECRET || '', token)) {
    if (wantsJson) return json(res, 400, { ok: false });
    return page(res, 400, lang, { title: es ? 'Enlace no válido' : 'Link not valid', paragraphs: [es ? 'Este enlace no es válido.' : 'This link is not valid.'] });
  }
  if (req.method === 'GET') {
    return page(res, 200, lang, {
      title: es ? 'Cancelar alerta' : 'Stop this alert',
      paragraphs: [es ? 'Presiona el botón para dejar de recibir esta alerta.' : 'Press the button to stop this alert.'],
      form: { action: `/api/alerts?action=unsubscribe&lang=${lang}`, token, label: es ? 'Cancelar alerta' : 'Stop alert' },
    });
  }
  await unsubscribe(token, { env, store: blobStore() });
  if (wantsJson) return json(res, 200, { ok: true });
  return page(res, 200, lang, { title: es ? 'Alerta cancelada' : 'Alert stopped', paragraphs: [es ? 'No recibirás más avisos de esta alerta.' : 'You will not get more notices from this alert.'] });
}

async function handleDispatch(req, res, env) {
  const auth = String(req.headers.authorization || '');
  try {
    await verifyGithubToken(auth.replace(/^Bearer\s+/i, ''));
  } catch (error) {
    return json(res, 401, { ok: false, error: 'unauthorized' });
  }
  const events = validateEvents(req.body?.events);
  const deps = {
    env,
    store: blobStore(),
    mailer: resendMailer(env),
    pusher: {
      send: (subscription, message) => sendPush(subscription, message, {
        publicKey: env.VAPID_PUBLIC_KEY, privateKey: env.VAPID_PRIVATE_KEY, subject: env.VAPID_SUBJECT || 'mailto:hello@borderpulse.com',
      }),
    },
  };
  const counts = await dispatch(events, deps);
  const now = new Date();
  let housekeeping = null;
  const cfg = alertConfig(env);
  if ((cfg.push || cfg.email) && now.getUTCHours() === 9) {
    housekeeping = await cleanup({ store: deps.store }).catch((error) => ({ error: error.message }));
  }
  if (counts.push || counts.email) await umamiEvent('wait-alert-sent', { push: counts.push, email: counts.email });
  console.log('[alerts] dispatch', JSON.stringify({ ...counts, housekeeping }));
  return json(res, 200, { ok: true, ...counts, housekeeping });
}

export default async function handler(req, res) {
  const env = process.env;
  // Private Blob with OIDC: the function's token arrives as a request header.
  if (!env.BLOB_READ_WRITE_TOKEN && env.BLOB_STORE_ID && req.headers['x-vercel-oidc-token']) {
    env.VERCEL_OIDC_TOKEN = req.headers['x-vercel-oidc-token'];
  }
  const action = String(req.query?.action || '');
  try {
    if (action === 'config' && req.method === 'GET') {
      const cfg = alertConfig(env);
      res.setHeader('Vercel-CDN-Cache-Control', 'public, s-maxage=300');
      res.status(200);
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
      return res.end(JSON.stringify(cfg));
    }
    if (action === 'subscribe' && req.method === 'POST') {
      const origin = String(req.headers.origin || '');
      const previewOrigin = env.VERCEL_URL ? `https://${env.VERCEL_URL}` : null;
      if (!ALLOWED_ORIGINS.has(origin) && origin !== previewOrigin) return json(res, 403, { ok: false, errors: ['origin'] });
      if (!(req.headers['content-type'] || '').includes('application/json')) return json(res, 415, { ok: false });
      const result = await subscribe(req.body, {
        env, store: blobStore(), mailer: resendMailer(env), crossings: await crossings(),
      });
      return json(res, result.status, result.body);
    }
    if (action === 'confirm' && (req.method === 'GET' || req.method === 'POST')) return handleConfirm(req, res, env);
    if (action === 'unsubscribe' && (req.method === 'GET' || req.method === 'POST')) return handleUnsubscribe(req, res, env);
    if (action === 'dispatch' && req.method === 'POST') return handleDispatch(req, res, env);
    return json(res, 404, { ok: false });
  } catch (error) {
    console.error('[alerts]', action, error?.message);
    return json(res, 500, { ok: false });
  }
}
