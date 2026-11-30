import React, { useEffect, useMemo, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { subscribeToBorderData } from '@/lib/liveDataSubscription';
import { crossingForSlug, buildSlugMap } from '@/lib/slugs';
import { getWaitMinutes } from '@/components/utils/crossingDirection';
import { nowInTz } from '@/components/utils/crossingMeta';
import BorderPulseLogo from '@/components/BorderPulseLogo';
import { isSparseCell } from '@/lib/aggregates';
import { DEFAULT_LANE, laneLabel } from '@/lib/laneContext';
import { freshnessOf, fetchLabel, reportTimeLabel, FRESHNESS } from '@/lib/trustState';
import { destinationUrl, widgetClickUrl } from '@/lib/embedWidget';

const FLAG = { CA: '🇺🇸', AZ: '🇺🇸', NM: '🇺🇸', TX: '🇺🇸' };

export default function Embed() {
  const { slug } = useParams();
  const [params] = useSearchParams();
  const theme = params.get('theme') === 'dark' ? 'dark' : 'light';
  const lang = params.get('lang') === 'es' ? 'es' : 'en';
  const direction = 'northbound';
  const compact = params.get('compact') === 'true';

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const [crossings, setCrossings] = useState([]);
  const [aggregate, setAggregate] = useState(null);
  const [loaded, setLoaded] = useState(false);
  const [snapshotAt, setSnapshotAt] = useState(null);
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(timer);
  }, []);
  const freshness = freshnessOf(snapshotAt, now);
  // Same rule as Walk or Drive: a stale or undated snapshot can still be shown,
  // but it must not read as a current wait or as a comparison with normal.
  const stale = freshness.state === FRESHNESS.STALE || freshness.state === FRESHNESS.UNKNOWN;

  useEffect(() => {
    return subscribeToBorderData(doc => {
      setCrossings(doc.crossings || []);
      setSnapshotAt(doc.timestamp || null);
      setLoaded(true);
    });
  }, []);

  const crossing = useMemo(
    () => (crossings.length ? crossingForSlug(slug, crossings) : null),
    [crossings, slug],
  );
  const canonicalSlug = useMemo(() => {
    if (!crossing || !crossings.length) return slug;
    const { portToSlug } = buildSlugMap(crossings);
    return portToSlug[crossing.port_number] || slug;
  }, [crossing, crossings, slug]);

  useEffect(() => {
    if (!canonicalSlug || !crossing) return;
    let cancelled = false;
    fetch(`/data/aggregates/${canonicalSlug}.json`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => { if (!cancelled) setAggregate(data); })
      .catch(() => { if (!cancelled) setAggregate(null); });
    return () => { cancelled = true; };
  }, [canonicalSlug, crossing]);

  const wait = crossing ? getWaitMinutes(crossing, direction) : null;
  const isSouthbound = direction === 'southbound';

  const typicalDelta = useMemo(() => {
    if (isSouthbound) return null;
    if (wait == null) return null;
    const byHour = aggregate?.by_hour;
    if (!Array.isArray(byHour) || byHour.length === 0) return null;
    // Buckets are port-local; the aggregate carries its port's timezone.
    const { day, hour } = aggregate?.timezone
      ? nowInTz(aggregate.timezone)
      : { day: new Date().getDay(), hour: new Date().getHours() };
    const entry = byHour.find((h) => h.day === day && h.hour === hour);
    if (entry && typeof entry.median === 'number') {
      if (!isSparseCell(entry)) return { delta: wait - entry.median };
    }
    if (typeof aggregate?.overall_median === 'number') {
      return { delta: wait - aggregate.overall_median };
    }
    return null;
  }, [aggregate, wait, isSouthbound]);

  const isDark = theme === 'dark';
  const bg = isDark ? 'bg-gray-900' : 'bg-white';
  const text = isDark ? 'text-slate-100' : 'text-slate-900';
  const subtext = isDark ? 'text-slate-400' : 'text-slate-500';
  const border = isDark ? 'border-gray-800' : 'border-slate-200';
  const cardLink = widgetClickUrl(destinationUrl({ kind: 'crossing', id: canonicalSlug, lang }));

  if (!loaded) {
    return (
      <main className={`min-h-screen w-full flex items-center justify-center ${bg} ${text}`}>
        <div className={`text-xs ${subtext}`}>{lang === 'es' ? 'Cargando…' : 'Loading…'}</div>
      </main>
    );
  }

  if (!crossing) {
    return (
      <main className={`min-h-screen w-full flex flex-col items-center justify-center ${bg} ${text} p-3`}>
        <h1 className="text-sm font-medium">{lang === 'es' ? 'Cruce no encontrado' : 'Crossing not found'}</h1>
        <a href="https://borderpulse.com" target="_blank" rel="noopener" className={`mt-1 text-[11px] underline ${subtext}`}>
          borderpulse.com
        </a>
      </main>
    );
  }

  const directionLabel = isSouthbound
    ? (lang === 'es' ? 'Hacia México' : 'To Mexico')
    : (lang === 'es' ? 'Hacia EE.UU.' : 'To USA');

  const sourceLabel = isSouthbound
    ? (lang === 'es' ? 'Estimación' : 'Estimate')
    : `CBP · ${laneLabel(DEFAULT_LANE, lang)}`;

  const deltaText = (() => {
    if (!typicalDelta) return null;
    const d = Math.round(typicalDelta.delta);
    if (Math.abs(d) <= 15) {
      return { text: lang === 'es' ? '≈ normal' : '≈ typical', tone: 'neutral' };
    }
    if (d > 15) {
      return {
        text: lang === 'es' ? `+${d} min vs. lo normal` : `+${d} min vs. typical`,
        tone: 'high',
      };
    }
    return {
      text: lang === 'es' ? `−${Math.abs(d)} min vs. lo normal` : `−${Math.abs(d)} min vs. typical`,
      tone: 'low',
    };
  })();

  const deltaColor = deltaText
    ? (deltaText.tone === 'high'
        ? (isDark ? 'text-rose-400' : 'text-rose-700')
        : deltaText.tone === 'low'
          ? (isDark ? 'text-emerald-400' : 'text-emerald-700')
          : subtext)
    : '';

  const padding = compact ? 'p-2.5' : 'p-3';
  const waitSize = compact ? 'text-3xl' : 'text-4xl';

  return (
    <main
      className={`min-h-screen w-full ${bg} ${text} flex flex-col font-sans`}
      style={{ fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif' }}
    >
      <div className={`flex-1 ${padding} flex flex-col gap-1.5 min-w-0`}>
        <div className="flex items-center justify-between gap-2 min-w-0">
          <div className="flex items-center gap-1.5 min-w-0">
            <h1 className="truncate text-[13px] font-semibold">{crossing.name}</h1>
            <span className="text-xs shrink-0" aria-hidden="true">{FLAG[crossing.state] || ''}</span>
          </div>
          <span className={`text-[10px] uppercase tracking-wide ${subtext} shrink-0`}>
            {directionLabel}
          </span>
        </div>

        <div className="flex items-baseline gap-2 min-w-0">
          {wait != null ? (
            <>
              <span className={`${waitSize} font-bold leading-none tabular-nums ${stale ? 'opacity-50' : ''}`}>{wait}</span>
              <span className={`text-xs ${subtext}`}>min</span>
            </>
          ) : (
            <span className={`text-base font-medium ${subtext} leading-tight`}>
              {lang === 'es' ? 'Sin tiempo reportado' : 'No current wait reported'}
            </span>
          )}
          <span className={`text-[10px] ml-auto ${subtext} shrink-0`}>{sourceLabel}</span>
        </div>

        {!compact && !stale && deltaText && (
          <div className={`text-[11px] font-medium ${deltaColor}`}>{deltaText.text}</div>
        )}

        <div className={`mt-auto flex items-center justify-between gap-2 text-[10px] ${subtext}`}>
          <div className="flex min-w-0 flex-col gap-1">
            {wait != null ? (
              <>
                <span>{reportTimeLabel(crossing.lanes?.passenger_standard?.update_time, lang)}</span>
              </>
            ) : (
              <span className="truncate">
                {lang === 'es' ? 'Sin reporte de espera de CBP' : 'No CBP wait report'}
              </span>
            )}
            <span
              role={stale ? 'status' : undefined}
              className={stale ? `font-medium ${isDark ? 'text-amber-300' : 'text-amber-800'}` : undefined}
            >
              {fetchLabel(freshness.state, freshness.age, lang)}
              {stale && (lang === 'es' ? ' · Revisa borderpulse.com' : ' · Check borderpulse.com')}
            </span>
          </div>
        </div>
      </div>

      <a
        href={cardLink}
        target="_blank"
        rel="noopener"
        className={`flex items-center justify-between gap-2 px-2.5 py-1.5 border-t ${border} ${isDark ? 'hover:bg-gray-800/40' : 'hover:bg-slate-50'} transition-colors`}
      >
        <div className="flex items-center gap-1.5 min-w-0">
          <BorderPulseLogo size={16} />
          <span className={`text-[10px] font-medium ${subtext} truncate`}>
            {lang === 'es' ? 'Datos por Border Pulse' : 'Powered by Border Pulse'}
          </span>
        </div>
        <span className={`text-[10px] ${subtext} shrink-0`}>borderpulse.com →</span>
      </a>
    </main>
  );
}
