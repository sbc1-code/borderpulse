import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { updatePageMeta, resetPageMeta } from '@/lib/seo';
import { track } from '@/lib/analytics';
import { subscribeToBorderData } from '@/lib/liveDataSubscription';
import { FRESHNESS, fetchLabel, freshnessOf } from '@/lib/trustState';
import { CITIES_META, CITIES_PATHS, citiesIndexRows } from '@/lib/citiesIndex';

// Where the Cities button goes: every border city with a report, one tap each.
export default function Cities({ lang = 'en' }) {
  const es = lang === 'es';
  const meta = CITIES_META[lang];
  const [feed, setFeed] = useState({ crossings: [], fetchedAt: null, loading: true });
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const canonical = `https://borderpulse.com${CITIES_PATHS[lang]}`;
    updatePageMeta({ title: meta.title, description: meta.desc, ogTitle: meta.title, ogDescription: meta.desc, ogUrl: canonical, canonical, lang });
    return () => resetPageMeta();
  }, [lang, meta]);

  useEffect(() => subscribeToBorderData((data) => {
    setFeed({ crossings: data.crossings || [], fetchedAt: data.timestamp || null, loading: false });
  }), []);

  // A page left open crosses into stale on its own.
  useEffect(() => {
    const tick = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(tick);
  }, []);

  const rows = useMemo(() => citiesIndexRows(feed.crossings, lang), [feed.crossings, lang]);
  const { state, age } = freshnessOf(feed.fetchedAt, now);
  const stale = !feed.loading && (state === FRESHNESS.STALE || state === FRESHNESS.UNKNOWN);

  const value = (row) => {
    if (feed.loading) return '…';
    if (row.closed) return es ? 'Cerrado' : 'Closed';
    if (row.wait == null) return es ? 'Sin reporte' : 'No report';
    return `${row.wait} min`;
  };

  return (
    <div className="mx-auto max-w-[1100px] p-4 sm:p-6">
      <div className="mb-3">
        <Link to={es ? '/es/' : '/'} className="-ml-2 inline-flex min-h-11 items-center gap-1 rounded-md px-3 text-sm font-medium hover:bg-slate-100 dark:hover:bg-gray-800">
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />{es ? 'Todos los cruces' : 'All crossings'}
        </Link>
      </div>
      <header className="mb-5">
        <h1 className="text-2xl font-bold text-slate-950 dark:text-white sm:text-3xl">{meta.h1}</h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{meta.intro}</p>
        <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
          {es ? 'Autos, fila normal, hacia Estados Unidos, salvo que se indique otro carril. ' : 'Standard car lanes, entering the U.S., unless another lane is named. '}
          {feed.loading ? (es ? 'Cargando el reporte de CBP…' : 'Loading the CBP report…') : `${fetchLabel(state, age, lang)}.`}
        </p>
        {stale && (
          <p role="status" className="mt-2 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-200">
            {es
              ? 'Esta consulta ya no es reciente. Las cifras pueden no reflejar la fila actual.'
              : 'This snapshot is no longer recent. The numbers may not reflect the current line.'}
          </p>
        )}
      </header>

      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" data-testid="cities-list">
        {rows.map((city) => (
          <li key={city.id}>
            <Link
              to={city.href}
              onClick={() => track('city-open', { city: city.id, source: 'cities' })}
              className="block h-full rounded-xl border border-slate-200 bg-white p-4 hover:border-slate-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 dark:border-gray-700 dark:bg-gray-900 dark:hover:border-gray-500"
            >
              <span className="flex items-start justify-between gap-2">
                <span>
                  <span className="block font-semibold text-slate-950 dark:text-white">{city.name}</span>
                  <span className="block text-xs text-slate-600 dark:text-slate-400">{es ? `Hacia ${city.from}` : `To ${city.from}`}</span>
                </span>
                <ArrowRight className="mt-0.5 h-4 w-4 shrink-0 text-slate-500 dark:text-slate-400" aria-hidden="true" />
              </span>
              <span className={`mt-2 block text-sm ${stale ? 'opacity-70' : ''}`}>
                {city.crossings.map((row) => (
                  <span key={row.slug} className="flex items-baseline justify-between gap-3 py-0.5">
                    <span className="text-slate-700 dark:text-slate-300">{row.label}{row.lane && <span className="block text-xs text-slate-600 dark:text-slate-400">{row.lane}</span>}</span>{' '}
                    <span className={`whitespace-nowrap tabular-nums ${!feed.loading && !row.closed && row.wait != null ? 'font-semibold text-slate-950 dark:text-white' : 'text-slate-600 dark:text-slate-400'}`}>{value(row)}</span>
                  </span>
                ))}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
