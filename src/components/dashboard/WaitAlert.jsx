import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Bell, BellOff, ChevronDown } from 'lucide-react';
import {
  ALERT_THRESHOLDS, DEFAULT_THRESHOLD, SERVER_ALERTS_KEY, TAB_WATCH_HOURS, TAB_WATCH_KEY,
  alertLaneName, alertMessage, cleanServerAlerts, crossedBelow, isAlertLane, isValidEmail,
  laneWaitMinutes, parseServerAlerts, parseTabWatches,
} from '@/lib/waitAlerts';
import { track } from '@/lib/analytics';
import { shareLink, whatsappHref } from '@/lib/shareLink';

// "Tell me when the line drops": a wait alert for the lane being viewed.
// Works with no account: the page checks each live refresh while it is open
// and notifies in the browser. Alerts that reach a closed page (push to this
// device, or email with double opt-in) appear only when /api/alerts reports
// them switched on. See src/lib/waitAlerts.js and docs/WAIT-ALERTS.md.
const COPY = {
  en: {
    title: 'Watch this wait',
    hint: 'Get a notice when it drops',
    lead: (lane) => `Get a notice when the CBP-reported wait for the ${lane} drops to:`,
    minutes: (n) => `${n} min`,
    tab: 'Notify me while this page is open',
    tabNote: `Checks each live update while this page stays open, for up to ${TAB_WATCH_HOURS} hours. Nothing leaves this browser.`,
    push: 'Notify this device, even when closed',
    email: 'Email me instead',
    emailLabel: 'Email address',
    emailConsent: 'Email me when this alert triggers. Every email has a one-click stop link.',
    emailSend: 'Send confirmation',
    emailBad: 'Enter a valid email address.',
    emailConsentNeeded: 'Check the box to agree to alert emails.',
    pending: 'Check your inbox and press Confirm. The alert starts after that.',
    watching: (n, lane) => `Watching: ${lane}, ${n} min or less.`,
    watchingServer: (n, lane, method) => `${method === 'email' ? 'Email' : 'This device'}: ${lane}, ${n} min or less.`,
    pendingShort: 'waiting for you to confirm',
    already: (now) => `CBP reports ${now} min right now, already at or under. You will get a notice if it rises and drops back to this level.`,
    stop: 'Stop',
    blocked: 'Browser notifications are blocked, so the notice will show on this page.',
    failed: 'That did not work. Try again in a minute.',
    privacy: 'How alerts handle your data',
  },
  es: {
    title: 'Vigilar esta espera',
    hint: 'Recibe un aviso cuando baje',
    lead: (lane) => `Recibe un aviso cuando la espera que reporta CBP en el ${lane} baje a:`,
    minutes: (n) => `${n} min`,
    tab: 'Avísame mientras esta página esté abierta',
    tabNote: `Revisa cada actualización en vivo mientras esta página siga abierta, hasta ${TAB_WATCH_HOURS} horas. Nada sale de este navegador.`,
    push: 'Avisar a este dispositivo, aunque esté cerrado',
    email: 'Mejor por correo',
    emailLabel: 'Correo electrónico',
    emailConsent: 'Envíame un correo cuando se cumpla esta alerta. Cada correo trae un enlace para cancelar con un clic.',
    emailSend: 'Enviar confirmación',
    emailBad: 'Escribe un correo válido.',
    emailConsentNeeded: 'Marca la casilla para aceptar los correos de alerta.',
    pending: 'Revisa tu correo y presiona Confirmar. La alerta empieza después de eso.',
    watching: (n, lane) => `Vigilando: ${lane}, ${n} min o menos.`,
    watchingServer: (n, lane, method) => `${method === 'email' ? 'Correo' : 'Este dispositivo'}: ${lane}, ${n} min o menos.`,
    pendingShort: 'falta que confirmes',
    already: (now) => `CBP reporta ${now} min ahora mismo, ya está a o por debajo. Recibirás un aviso si sube y vuelve a bajar a ese nivel.`,
    stop: 'Cancelar',
    blocked: 'Las notificaciones del navegador están bloqueadas, así que el aviso aparecerá en esta página.',
    failed: 'No funcionó. Inténtalo de nuevo en un minuto.',
    privacy: 'Cómo manejan tus datos las alertas',
  },
};

function readStorage(key) {
  try { return window.localStorage.getItem(key); } catch { return null; }
}

function writeStorage(key, value) {
  try { window.localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; }
}

function vapidKeyBytes(base64url) {
  const padded = `${base64url}${'='.repeat((4 - (base64url.length % 4)) % 4)}`.replace(/-/g, '+').replace(/_/g, '/');
  const raw = window.atob(padded);
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

async function showBrowserNotice(title, body, url) {
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return false;
  try {
    const reg = navigator.serviceWorker ? await navigator.serviceWorker.getRegistration() : null;
    if (reg) { await reg.showNotification(title, { body, tag: 'bp-wait-alert', data: { url }, icon: '/favicon.svg' }); return true; }
  } catch { /* fall through */ }
  try { new Notification(title, { body, icon: '/favicon.svg' }); return true; } catch { return false; }
}

let configPromise = null;
function loadAlertConfig() {
  if (!configPromise) {
    configPromise = (typeof window === 'undefined' || window.location.hostname === 'localhost'
      ? Promise.resolve({ push: false, email: false })
      : fetch('/api/alerts?action=config').then((r) => (r.ok ? r.json() : {})).catch(() => ({})))
      .then((c) => ({ push: c?.push === true && typeof c.vapidPublicKey === 'string', email: c?.email === true, vapidPublicKey: c?.vapidPublicKey || null }));
  }
  return configPromise;
}

export default function WaitAlert({ crossing, slug, language, lane, displayName }) {
  const lang = language === 'es' ? 'es' : 'en';
  const t = COPY[lang];
  const port = String(crossing?.port_number || '');
  const activeLane = isAlertLane(lane) ? lane : null;
  const laneName = activeLane ? alertLaneName(activeLane, lang) : '';
  const now = activeLane ? laneWaitMinutes(crossing, activeLane) : null;

  const [threshold, setThreshold] = useState(DEFAULT_THRESHOLD);
  const [watches, setWatches] = useState(() => parseTabWatches(readStorage(TAB_WATCH_KEY)));
  const [serverAlerts, setServerAlerts] = useState(() => parseServerAlerts(readStorage(SERVER_ALERTS_KEY)));
  const [config, setConfig] = useState({ push: false, email: false });
  const [mode, setMode] = useState(null); // null | 'email'
  const [email, setEmail] = useState('');
  const [consent, setConsent] = useState(false);
  const [message, setMessage] = useState(null);
  const [firedNotice, setFiredNotice] = useState(null);
  const [busy, setBusy] = useState(false);
  // One line until asked for: the card sits between the answer and everything else on the page.
  const [expanded, setExpanded] = useState(false);
  const honeypot = useRef(null);

  // Ask which delivery methods are on only once the visitor touches or tabs into the
  // card (or already has a device or email alert), so a plain page view never
  // calls the alerts function.
  const [wantConfig, setWantConfig] = useState(() => parseServerAlerts(readStorage(SERVER_ALERTS_KEY)).length > 0);
  const engage = useCallback(() => setWantConfig(true), []);
  useEffect(() => {
    if (!wantConfig) return undefined;
    let live = true;
    loadAlertConfig().then((c) => { if (live) setConfig(c); });
    return () => { live = false; };
  }, [wantConfig]);

  const saveWatches = useCallback((next) => { setWatches(next); writeStorage(TAB_WATCH_KEY, next); }, []);
  const saveServer = useCallback((next) => { const clean = cleanServerAlerts(next); setServerAlerts(clean); writeStorage(SERVER_ALERTS_KEY, clean); }, []);

  // Each live refresh: fire any watch on this crossing whose lane dropped
  // from above its level to at or under it, then remember the new reading.
  useEffect(() => {
    const current = parseTabWatches(readStorage(TAB_WATCH_KEY));
    let changed = current.length !== watches.length;
    const next = [];
    for (const w of current) {
      if (w.port !== port) { next.push(w); continue; }
      const minutes = laneWaitMinutes(crossing, w.lane);
      if (minutes == null) { next.push(w); continue; }
      if (crossedBelow(w.last, minutes, w.threshold)) {
        const msg = alertMessage({ name: displayName, lane: w.lane, threshold: w.threshold, minutes, lang });
        setFiredNotice({ ...msg, lane: w.lane, minutes });
        showBrowserNotice(msg.title, msg.body, window.location.pathname + window.location.search);
        if (!document.hasFocus()) document.title = `(!) ${document.title.replace(/^\(!\) /, '')}`;
        track('wait-alert-fired', { slug, lane: w.lane, threshold: w.threshold, method: 'tab' });
        changed = true;
        continue; // One notice per watch; set it again for another.
      }
      if (w.last !== minutes) changed = true;
      next.push({ ...w, last: minutes });
    }
    if (changed) saveWatches(next);
    // Only a new reading should run this.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [crossing, port]);

  useEffect(() => {
    const clear = () => { document.title = document.title.replace(/^\(!\) /, ''); };
    window.addEventListener('focus', clear);
    return () => window.removeEventListener('focus', clear);
  }, []);

  const mine = useMemo(() => watches.filter((w) => w.port === port), [watches, port]);
  const mineServer = useMemo(() => serverAlerts.filter((a) => a.port === port), [serverAlerts, port]);
  const pushReady = config.push && typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window;

  if (!activeLane || !port) return null;
  // An alert that is running, fired or half set up is always shown.
  const open = expanded || mine.length > 0 || mineServer.length > 0 || Boolean(firedNotice) || Boolean(message) || mode === 'email';

  const notePermission = async () => {
    if (typeof Notification === 'undefined') return 'unsupported';
    if (Notification.permission === 'default') {
      try { return await Notification.requestPermission(); } catch { return 'denied'; }
    }
    return Notification.permission;
  };

  const startTab = async () => {
    const permission = await notePermission();
    const watch = { port, lane: activeLane, threshold, createdAt: Date.now(), last: now };
    saveWatches([...parseTabWatches(readStorage(TAB_WATCH_KEY)).filter((w) => !(w.port === port && w.lane === activeLane)), watch]);
    setMessage(permission === 'granted' ? (now != null && now <= threshold ? t.already(now) : null) : t.blocked);
    track('wait-alert-set', { slug, lane: activeLane, threshold, method: 'tab' });
  };

  const post = (action, body) => fetch(`/api/alerts?action=${action}&lang=${lang}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  }).then(async (r) => ({ ok: r.ok, data: await r.json().catch(() => ({})) }));

  const startPush = async () => {
    setBusy(true); setMessage(null);
    try {
      const permission = await notePermission();
      if (permission !== 'granted') { setMessage(t.blocked); return; }
      const reg = await navigator.serviceWorker.ready;
      const subscription = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: vapidKeyBytes(config.vapidPublicKey) });
      const { ok, data } = await post('subscribe', { method: 'push', port, lane: activeLane, threshold, lang, subscription: subscription.toJSON(), website: honeypot.current?.value || '' });
      if (!ok || !data.token) throw new Error('subscribe failed');
      saveServer([...serverAlerts.filter((a) => !(a.port === port && a.lane === activeLane && a.method === 'push')), { port, lane: activeLane, threshold, method: 'push', token: data.token }]);
      setMessage(now != null && now <= threshold ? t.already(now) : null);
      track('wait-alert-set', { slug, lane: activeLane, threshold, method: 'push' });
    } catch {
      setMessage(t.failed);
    } finally { setBusy(false); }
  };

  const startEmail = async (event) => {
    event.preventDefault();
    if (!isValidEmail(email)) { setMessage(t.emailBad); return; }
    if (!consent) { setMessage(t.emailConsentNeeded); return; }
    setBusy(true); setMessage(null);
    try {
      const { ok, data } = await post('subscribe', { method: 'email', port, lane: activeLane, threshold, lang, email: email.trim(), consent: true, website: honeypot.current?.value || '' });
      if (!ok) throw new Error('subscribe failed');
      if (data.token) saveServer([...serverAlerts, { port, lane: activeLane, threshold, method: 'email', token: data.token, pending: true }]);
      setEmail(''); setConsent(false); setMode(null);
      setMessage(t.pending);
      track('wait-alert-set', { slug, lane: activeLane, threshold, method: 'email' });
    } catch {
      setMessage(t.failed);
    } finally { setBusy(false); }
  };

  const stopTab = (w) => {
    saveWatches(parseTabWatches(readStorage(TAB_WATCH_KEY)).filter((x) => !(x.port === w.port && x.lane === w.lane)));
    track('wait-alert-stop', { slug, lane: w.lane, method: 'tab' });
  };

  const stopServer = async (a) => {
    setBusy(true);
    try {
      if (a.method === 'push') {
        const reg = await navigator.serviceWorker?.getRegistration();
        const sub = await reg?.pushManager?.getSubscription();
        if (sub && !serverAlerts.some((x) => x !== a && x.method === 'push')) await sub.unsubscribe();
      }
      await post('unsubscribe', { t: a.token });
    } catch { /* the stored token still lets email links stop it */ }
    saveServer(serverAlerts.filter((x) => x !== a));
    track('wait-alert-stop', { slug, lane: a.lane, method: a.method });
    setBusy(false);
  };

  return (
    <section data-testid="wait-alert" aria-labelledby="wait-alert-title" onPointerDown={engage} onFocusCapture={engage} className="rounded-2xl border border-slate-200 bg-white px-3 py-1.5 sm:px-4 dark:border-slate-700 dark:bg-slate-900">
      <h2 className="m-0">
        <button
          type="button"
          id="wait-alert-title"
          aria-expanded={open}
          aria-controls="wait-alert-body"
          onClick={() => setExpanded((value) => !value)}
          className="flex min-h-11 w-full items-center gap-2 text-left"
        >
          <Bell aria-hidden="true" className="h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold text-slate-900 dark:text-slate-100">{t.title}</span>
            {!open && <span className="block text-xs font-normal text-slate-600 dark:text-slate-300">{t.hint}</span>}
          </span>
          <ChevronDown aria-hidden="true" className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${open ? 'rotate-180' : ''}`} />
        </button>
      </h2>
      {open && (
      <div id="wait-alert-body" className="flex items-start gap-2">
        <span aria-hidden="true" className="w-4 shrink-0" />
        <div className="min-w-0 flex-1">

          {firedNotice && (
            <p role="alert" className="mt-2 rounded-md bg-emerald-50 p-2 text-sm font-medium text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-100">
              {firedNotice.title}. {firedNotice.body}{' '}
              {/* The moment a line drops is the moment worth passing on. */}
              <a
                href={whatsappHref(
                  lang === 'es'
                    ? `${displayName} bajó a ${firedNotice.minutes} min (${alertLaneName(firedNotice.lane, lang)}).`
                    : `${displayName} dropped to ${firedNotice.minutes} min (${alertLaneName(firedNotice.lane, lang)}).`,
                  shareLink({ slug, lane: firedNotice.lane, language: lang, channel: 'alert' }),
                )}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => track('alert-share', { slug, lane: firedNotice.lane })}
                className="underline underline-offset-4"
              >
                {lang === 'es' ? 'Avisar por WhatsApp' : 'Tell people on WhatsApp'}
              </a>
            </p>
          )}

          <p className="mt-1 text-sm text-slate-800 dark:text-slate-200">{t.lead(laneName)}</p>
          <div role="radiogroup" aria-label={t.title} className="mt-2 flex flex-wrap gap-2">
            {ALERT_THRESHOLDS.map((n) => (
              <button
                key={n}
                type="button"
                role="radio"
                aria-checked={threshold === n}
                onClick={() => setThreshold(n)}
                className={`min-h-11 rounded-full border px-3 text-sm font-medium ${threshold === n
                  ? 'border-emerald-700 bg-emerald-700 text-white dark:border-emerald-500'
                  : 'border-slate-300 text-slate-800 dark:border-slate-600 dark:text-slate-200'}`}
              >
                {t.minutes(n)}
              </button>
            ))}
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={startTab} className="min-h-11 rounded-md bg-emerald-700 px-3 text-sm font-semibold text-white hover:bg-emerald-800">
              {t.tab}
            </button>
            {pushReady && (
              <button type="button" disabled={busy} onClick={startPush} className="min-h-11 rounded-md border border-emerald-700 px-3 text-sm font-semibold text-emerald-800 hover:bg-emerald-50 disabled:opacity-50 dark:border-emerald-500 dark:text-emerald-300 dark:hover:bg-emerald-950/40">
                {t.push}
              </button>
            )}
            {config.email && mode !== 'email' && (
              <button type="button" onClick={() => setMode('email')} className="min-h-11 rounded-md px-3 text-sm font-medium text-slate-700 underline dark:text-slate-300">
                {t.email}
              </button>
            )}
          </div>
          <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">{t.tabNote}</p>

          {config.email && mode === 'email' && (
            <form onSubmit={startEmail} className="mt-3 space-y-2" noValidate>
              <label className="block text-sm font-medium text-slate-900 dark:text-slate-100" htmlFor="wait-alert-email">{t.emailLabel}</label>
              <input
                id="wait-alert-email" type="email" autoComplete="email" inputMode="email" value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="min-h-11 w-full max-w-md rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900 dark:border-slate-600 dark:bg-slate-950 dark:text-slate-100"
              />
              <input ref={honeypot} type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
              <label className="flex items-start gap-2 text-sm text-slate-800 dark:text-slate-200">
                <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-1 h-4 w-4" />
                <span>{t.emailConsent}</span>
              </label>
              <button type="submit" disabled={busy} className="min-h-11 rounded-md bg-emerald-700 px-3 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50">
                {t.emailSend}
              </button>
            </form>
          )}

          {message && <p role="status" className="mt-2 text-sm text-slate-800 dark:text-slate-200">{message}</p>}

          {(mine.length > 0 || mineServer.length > 0) && (
            <ul className="mt-3 space-y-1">
              {mine.map((w) => (
                <li key={`tab-${w.lane}`} className="flex items-center justify-between gap-2 text-sm text-slate-800 dark:text-slate-200">
                  <span>{t.watching(w.threshold, alertLaneName(w.lane, lang))}</span>
                  <button type="button" onClick={() => stopTab(w)} className="inline-flex min-h-11 items-center gap-1 text-sm text-slate-600 underline dark:text-slate-300">
                    <BellOff aria-hidden="true" className="h-3.5 w-3.5" />{t.stop}
                  </button>
                </li>
              ))}
              {mineServer.map((a) => (
                <li key={`${a.method}-${a.token}`} className="flex items-center justify-between gap-2 text-sm text-slate-800 dark:text-slate-200">
                  <span>{t.watchingServer(a.threshold, alertLaneName(a.lane, lang), a.method)}{a.pending ? ` (${t.pendingShort})` : ''}</span>
                  <button type="button" disabled={busy} onClick={() => stopServer(a)} className="inline-flex min-h-11 items-center gap-1 text-sm text-slate-600 underline dark:text-slate-300">
                    <BellOff aria-hidden="true" className="h-3.5 w-3.5" />{t.stop}
                  </button>
                </li>
              ))}
            </ul>
          )}
          <a href={lang === 'es' ? '/privacidad#wait-alerts' : '/privacy#wait-alerts'} className="mt-2 inline-flex min-h-11 items-center text-xs text-slate-600 underline dark:text-slate-300">{t.privacy}</a>
        </div>
      </div>
      )}
    </section>
  );
}
