import React, { useEffect, useState } from 'react';
import { adOptOutReason, setAdOptOut } from '@/lib/adChoice';

// The "Do not sell or share" switch. Saving the choice keeps the ad script
// off on this browser (see AdsterraBanner and GoogleAdBanner). A Global
// Privacy Control signal does the same, and the switch cannot override it.
export default function AdOptOut({ lang = 'en' }) {
  const es = lang === 'es';
  const [reason, setReason] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setReason(adOptOutReason());
    setReady(true);
  }, []);

  const optedOut = reason !== null;
  const toggle = () => {
    const next = !optedOut;
    setAdOptOut(next);
    setReason(adOptOutReason());
  };

  if (!ready) return null;

  if (reason === 'gpc') {
    return (
      <p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
        {es
          ? 'Tu navegador envía una señal de Global Privacy Control, así que el script publicitario está apagado en este navegador.'
          : 'Your browser is sending a Global Privacy Control signal, so the ad script is off on this browser.'}
      </p>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        role="switch"
        aria-checked={optedOut}
        onClick={toggle}
        className="inline-flex min-h-11 items-center rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-900 hover:bg-slate-50 dark:border-gray-600 dark:bg-gray-800 dark:text-white dark:hover:bg-gray-700"
      >
        {optedOut
          ? (es ? 'Volver a permitir publicidad de red' : 'Allow network ads again')
          : (es ? 'No vender ni compartir mis datos' : 'Do not sell or share my info')}
      </button>
      <span role="status" className="text-sm text-slate-600 dark:text-slate-400">
        {optedOut
          ? (es ? 'Listo: el script publicitario está apagado en este navegador.' : 'Done: the ad script is off on this browser.')
          : (es ? 'El script publicitario puede cargarse en este navegador.' : 'The ad script can load on this browser.')}
      </span>
    </div>
  );
}
