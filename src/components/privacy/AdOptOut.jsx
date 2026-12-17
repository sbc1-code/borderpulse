import React, { useEffect, useState } from 'react';
import { adOptOutReason, setAdOptOut } from '@/lib/adChoice';

// Keep existing preferences. Global Privacy Control takes precedence.
export default function AdOptOut({ lang = 'en' }) {
  const es = lang === 'es';
  const [reason, setReason] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const sync = () => setReason(adOptOutReason());
    sync();
    setReady(true);
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);

  const optedOut = reason !== null;
  const toggle = () => {
    const next = !optedOut;
    setAdOptOut(next);
    setReason(adOptOutReason());
  };

  if (!ready) return null;

  if (reason === 'unavailable') {
    return (
      <div role="status" className="text-sm">
        <p>{es
          ? 'No pudimos verificar tu preferencia. Para guardar tu elección, habilita el almacenamiento o usa Global Privacy Control.'
          : 'We could not verify your preference. To save your choice, enable browser storage or use Global Privacy Control.'}</p>
        <button type="button" className="min-h-11 underline" onClick={() => {
          if (setAdOptOut(true)) window.location.reload();
        }}>{es ? 'Reintentar la exclusión' : 'Retry opt-out'}</button>
      </div>
    );
  }

  if (reason === 'gpc') {
    return (
      <p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
        {es
          ? 'Tu navegador indica que prefieres no vender ni compartir tus datos mediante Global Privacy Control.'
          : 'Your browser has opted out through Global Privacy Control.'}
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
          ? (es ? 'Quitar la preferencia de exclusión' : 'Clear opt-out preference')
          : (es ? 'No vender ni compartir mis datos' : 'Do not sell or share my info')}
      </button>
      <span role="status" className="text-sm text-slate-600 dark:text-slate-400">
        {optedOut
          ? (es ? 'Tu preferencia de exclusión está guardada en este navegador.' : 'Your opt-out is saved in this browser.')
          : (es ? 'No hay una preferencia guardada en este navegador.' : 'No preference is saved in this browser.')}
      </span>
    </div>
  );
}
