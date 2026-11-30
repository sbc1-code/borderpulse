import React, { useEffect, useMemo, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { subscribeToBorderData } from '@/lib/liveDataSubscription';
import { crossingForSlug } from '@/lib/slugs';
import { availableLaneWait } from '@/lib/crossingAvailability';
import BorderPulseLogo from '@/components/BorderPulseLogo';
import { DEFAULT_LANE, laneLabel } from '@/lib/laneContext';
import { freshnessOf, fetchLabel, reportTimeLabel, FRESHNESS } from '@/lib/trustState';
import { cityById } from '@/lib/sponsors';
import { destinationUrl, widgetClickUrl } from '@/lib/embedWidget';

// City widget: every crossing into one border city, standard passenger lane,
// in the order the city page lists them. Shortest is marked only while the
// snapshot is fresh enough to support a comparison. No ads, ever.
export default function EmbedCity() {
  const { city: cityId } = useParams();
  const [params] = useSearchParams();
  const theme = params.get('theme') === 'dark' ? 'dark' : 'light';
  const lang = params.get('lang') === 'es' ? 'es' : 'en';
  const es = lang === 'es';
  const city = cityById(cityId);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const [crossings, setCrossings] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [snapshotAt, setSnapshotAt] = useState(null);
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    return subscribeToBorderData(doc => {
      setCrossings(doc.crossings || []);
      setSnapshotAt(doc.timestamp || null);
      setLoaded(true);
    });
  }, []);

  const freshness = freshnessOf(snapshotAt, now);
  const usable = freshness.state === FRESHNESS.FRESH || freshness.state === FRESHNESS.AGING;

  const rows = useMemo(() => {
    if (!city || !crossings.length) return [];
    return city.crossings.map(([slug, label]) => {
      const crossing = crossingForSlug(slug, crossings);
      const closed = (crossing?.port_status || '').trim().toLowerCase() === 'closed';
      const wait = crossing ? availableLaneWait(crossing, DEFAULT_LANE) : null;
      return {
        slug,
        label,
        wait,
        closed,
        reportTime: crossing?.lanes?.[DEFAULT_LANE]?.update_time,
      };
    });
  }, [city, crossings]);

  const shortest = useMemo(() => {
    if (!usable) return null;
    const reported = rows.filter(r => r.wait != null);
    if (reported.length < 2) return null;
    return reported.reduce((best, r) => (r.wait < best.wait ? r : best)).slug;
  }, [rows, usable]);

  const isDark = theme === 'dark';
  const bg = isDark ? 'bg-gray-900' : 'bg-white';
  const text = isDark ? 'text-slate-100' : 'text-slate-900';
  const subtext = isDark ? 'text-slate-400' : 'text-slate-500';
  const border = isDark ? 'border-gray-800' : 'border-slate-200';

  if (!city) {
    return (
      <main className={`min-h-screen w-full flex flex-col items-center justify-center ${bg} ${text} p-3`}>
        <h1 className="text-sm font-medium">{es ? 'Ciudad no encontrada' : 'City not found'}</h1>
        <a href="https://borderpulse.com" target="_blank" rel="noopener" className={`mt-1 text-[11px] underline ${subtext}`}>
          borderpulse.com
        </a>
      </main>
    );
  }

  if (!loaded) {
    return (
      <main className={`min-h-screen w-full flex items-center justify-center ${bg} ${text}`}>
        <div className={`text-xs ${subtext}`}>{es ? 'Cargando…' : 'Loading…'}</div>
      </main>
    );
  }

  const cityLink = widgetClickUrl(destinationUrl({ kind: 'city', id: city.id, lang }));
  const crossingLink = (slug) => widgetClickUrl(destinationUrl({ kind: 'crossing', id: slug, lang }));

  return (
    <main
      className={`min-h-screen w-full ${bg} ${text} flex flex-col font-sans`}
      style={{ fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif' }}
    >
      <div className="flex-1 p-3 flex flex-col gap-1.5 min-w-0">
        <div className="flex items-center justify-between gap-2 min-w-0">
          <h1 className="truncate text-[13px] font-semibold">
            {es ? `Cruces de ${city.name}` : `${city.name} crossings`}
          </h1>
          <span className={`text-[10px] uppercase tracking-wide ${subtext} shrink-0`}>
            {es ? 'Hacia EE.UU.' : 'To USA'}
          </span>
        </div>

        <ul className={`divide-y ${isDark ? 'divide-gray-800' : 'divide-slate-100'}`}>
          {rows.map((row) => (
            <li key={row.slug} className="h-[30px] flex items-center justify-between gap-2 min-w-0" title={reportTimeLabel(row.reportTime, lang)}>
              <a
                href={crossingLink(row.slug)}
                target="_blank"
                rel="noopener"
                className="truncate text-xs font-medium hover:underline"
              >
                {row.label}
              </a>
              <span className="flex items-baseline gap-1.5 shrink-0">
                {row.slug === shortest && (
                  <span className={`text-[10px] font-medium ${isDark ? 'text-emerald-400' : 'text-emerald-700'}`}>
                    {es ? 'Menor' : 'Shortest'}
                  </span>
                )}
                {row.wait != null ? (
                  <span className={`text-sm font-bold tabular-nums ${usable ? '' : 'opacity-50'}`}>
                    {row.wait}<span className={`ml-0.5 text-[10px] font-normal ${subtext}`}>min</span>
                  </span>
                ) : (
                  <span className={`text-[11px] ${subtext}`}>
                    {row.closed ? (es ? 'Cerrado' : 'Closed') : (es ? 'Sin reporte' : 'No report')}
                  </span>
                )}
              </span>
            </li>
          ))}
        </ul>

        <div className={`mt-auto flex flex-col gap-0.5 text-[10px] ${subtext}`}>
          <span>CBP · {laneLabel(DEFAULT_LANE, lang)}</span>
          <span
            role={usable ? undefined : 'status'}
            className={usable ? undefined : `font-medium ${isDark ? 'text-amber-300' : 'text-amber-800'}`}
          >
            {fetchLabel(freshness.state, freshness.age, lang)}
            {!usable && (es ? ' · Revisa borderpulse.com' : ' · Check borderpulse.com')}
          </span>
        </div>
      </div>

      <a
        href={cityLink}
        target="_blank"
        rel="noopener"
        className={`flex items-center justify-between gap-2 px-2.5 py-1.5 border-t ${border} ${isDark ? 'hover:bg-gray-800/40' : 'hover:bg-slate-50'} transition-colors`}
      >
        <div className="flex items-center gap-1.5 min-w-0">
          <BorderPulseLogo size={16} />
          <span className={`text-[10px] font-medium ${subtext} truncate`}>
            {es ? 'Datos por Border Pulse' : 'Powered by Border Pulse'}
          </span>
        </div>
        <span className={`text-[10px] ${subtext} shrink-0`}>borderpulse.com →</span>
      </a>
    </main>
  );
}
