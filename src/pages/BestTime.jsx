import React, { Suspense, useEffect, useMemo, useState } from 'react';
import { useParams, useSearchParams, Link, Navigate } from 'react-router-dom';
import { ArrowLeft, Clock, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { subscribeToBorderData } from '@/lib/liveDataSubscription';
import { buildSlugMap } from '@/lib/slugs';
import { updatePageMeta, resetPageMeta } from '@/lib/seo';
import { bestTimeIndexMeta } from '@/lib/pageMeta';
import { bestTimeDescription, bestTimeTitle } from '@/lib/bestTimeMeta';
import { planningLinks } from '@/lib/planningLinks';
import { nearestCrossings } from '@/lib/geo';
import { usePersistentLanguage } from '@/lib/useLanguage';
import { nowInPortTz } from '@/components/utils/crossingMeta';
import { isSparseCell } from '@/lib/aggregates';
import { pickLightestHour } from '@/lib/recommendations';
import { DEFAULT_LANE, laneLabel, normalizeLane, withLane } from '@/lib/laneContext';
import PortSponsor from '@/components/sponsors/PortSponsor';
import { sponsorForPort } from '@/lib/sponsors';
import { GOOGLE_ADS_ENABLED } from '@/lib/googleAds';
// One Google spot at the bottom, only where no local business card shows.
const GoogleAdBanner = GOOGLE_ADS_ENABLED ? React.lazy(() => import('@/components/ads/GoogleAdBanner')) : null;

const DAY_LABELS = {
  en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  es: ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'],
};
const DAY_SHORT = {
  en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  es: ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'],
};

function formatHour12(h, lang) {
  const suffix = h >= 12 ? (lang === 'en' ? 'PM' : 'p. m.') : (lang === 'en' ? 'AM' : 'a. m.');
  return `${h % 12 || 12} ${suffix}`;
}

function dayMedianFor(byHour, day) {
  if (!Array.isArray(byHour) || !byHour.length) return null;
  const day_entries = byHour.filter((h) => h.day === day && typeof h.median === 'number');
  if (!day_entries.length) return null;
  const sum = day_entries.reduce((acc, h) => acc + h.median, 0);
  return Math.round(sum / day_entries.length);
}

function HourBar({ entry, max, lang, isCurrentHour, isLightestHour }) {
  const median = entry?.median;
  const sparse = isSparseCell(entry);
  const widthPct = sparse || max === 0 ? 0 : Math.max(8, Math.round((median / max) * 100));
  const filledColor = sparse
    ? 'bg-slate-200 dark:bg-gray-700'
    // Same scale as the live number (src/lib/waitStatus.js): 15 and 45 minutes.
    : median < 15
      ? 'bg-emerald-500'
      : median < 45
      ? 'bg-amber-500'
        : 'bg-rose-700';
  const valueColor = median < 45 ? 'text-slate-950' : 'text-white';
  const ringClass = isLightestHour
    ? 'ring-2 ring-emerald-500'
    : isCurrentHour
      ? 'ring-2 ring-sky-500'
      : '';

  return (
    <div className="flex items-center gap-2">
      <div className="w-12 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
        {entry ? formatHour12(entry.hour, lang) : ''}
      </div>
      <div className={`flex-1 h-5 rounded-md bg-slate-100 dark:bg-gray-800 overflow-hidden ${ringClass}`}>
        <div className={`h-full ${filledColor} flex items-center justify-end pr-1.5`} style={{ width: `${widthPct}%` }}>
          {!sparse && (
            <span className={`text-xs font-bold tabular-nums ${valueColor}`}>
              {median}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

export function BestTimeIndex() {
  const language = usePersistentLanguage();
  const [crossings, setCrossings] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [aggregates, setAggregates] = useState({}); // port_number -> aggregate

  useEffect(() => {
    return subscribeToBorderData(doc => {
      setCrossings(doc.crossings || []);
      setLoaded(true);
    });
  }, []);

  const portToSlug = useMemo(() => {
    if (!crossings.length) return {};
    return buildSlugMap(crossings).portToSlug;
  }, [crossings]);

  useEffect(() => {
    if (!crossings.length) return;
    let cancelled = false;
    const slugs = crossings.map((c) => portToSlug[c.port_number]).filter(Boolean);
    Promise.all(
      slugs.map((s) =>
        fetch(`/data/aggregates/${s}.json`)
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null)
          .then((agg) => [s, agg])
      ),
    ).then((entries) => {
      if (cancelled) return;
      const map = {};
      for (const [s, agg] of entries) {
        if (agg) map[s] = agg;
      }
      setAggregates(map);
    });
    return () => { cancelled = true; };
  }, [crossings, portToSlug]);

  useEffect(() => {
    const { title, description } = bestTimeIndexMeta(language === 'en' ? 'en' : 'es', crossings.length);
    updatePageMeta({
      title,
      description,
      ogTitle: title,
      ogDescription: description,
      ogUrl: 'https://borderpulse.com/best-time/',
      canonical: 'https://borderpulse.com/best-time/',
    });
    return () => resetPageMeta();
  }, [language, crossings.length]);

  // Aggregate buckets are port-local; "today" must be evaluated per port.
  const rows = useMemo(() => {
    return crossings.map((c) => {
      const slug = portToSlug[c.port_number];
      const agg = slug ? aggregates[slug] : null;
      const { day: portToday } = nowInPortTz(c);
      const light = agg ? pickLightestHour(c, agg.by_hour, portToday) : null;
      const dayMed = agg ? dayMedianFor(agg.by_hour, portToday) : null;
      return { crossing: c, slug, light, day: portToday, dayMedian: dayMed };
    }).filter((r) => r.slug)
      .sort((a, b) => {
        // sort by lightest median asc, with no-data at the end
        const am = a.light?.median;
        const bm = b.light?.median;
        if (am == null && bm == null) return a.crossing.name.localeCompare(b.crossing.name);
        if (am == null) return 1;
        if (bm == null) return -1;
        return am - bm;
      });
  }, [crossings, portToSlug, aggregates]);

  if (!loaded) {
    return <div className="p-6 max-w-[1100px] mx-auto text-sm text-slate-500">{language === 'en' ? 'Loading…' : 'Cargando…'}</div>;
  }

  return (
    <div className="p-3 sm:p-4 lg:p-6 max-w-[1100px] mx-auto">
      <div className="mb-3">
        <Button asChild variant="ghost" size="sm" className="gap-1 min-h-11 -ml-2">
          <Link to="/">
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="text-xs">{language === 'en' ? 'All crossings' : 'Todos los cruces'}</span>
          </Link>
        </Button>
      </div>

      <header className="mb-5">
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
          {language === 'en'
            ? 'Best time to cross: historical patterns by crossing'
            : 'Mejor hora para cruzar: patrones históricos por cruce'}
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-2">
          {language === 'en'
            ? 'Sorted by typical lightest-hour median wait. 30-day rolling standard-passenger sample from U.S. Customs and Border Protection.'
            : 'Ordenado por mediana de espera en la hora más ligera. Muestra rotativa de auto estándar de 30 días de U.S. Customs and Border Protection.'}
        </p>
      </header>

      <div className="mb-4 rounded-lg border border-slate-200 dark:border-gray-700 bg-slate-50 dark:bg-gray-900/40 px-4 py-3 text-xs text-slate-700 dark:text-slate-300">
        <div className="font-semibold text-slate-900 dark:text-white mb-1.5">
          {language === 'en' ? 'How to read this' : 'Cómo leer esta tabla'}
        </div>
        <ul className="space-y-1 list-disc pl-5">
          <li>
            {language === 'en'
              ? 'Historical lightest hour is the lowest median for each crossing’s local weekday over the last 30 days. It covers the full day, including hours already passed—not just the hours remaining today. It is not a forecast.'
              : 'La hora histórica más ligera es la de menor mediana para el día local de cada cruce en los últimos 30 días. Incluye todo el día, incluso horas que ya pasaron, no solo las que quedan hoy. No es un pronóstico.'}
          </li>
          <li>
            {language === 'en' ? (
              <>
                Median is in minutes:{' '}
                <span className="inline-flex items-center gap-1"><span className="inline-block w-2 h-2 rounded-full" style={{ background: 'rgb(16 185 129)' }} />under 30m = quick</span>{', '}
                <span className="inline-flex items-center gap-1"><span className="inline-block w-2 h-2 rounded-full" style={{ background: 'rgb(245 158 11)' }} />30-60m = typical</span>{', '}
                <span className="inline-flex items-center gap-1"><span className="inline-block w-2 h-2 rounded-full" style={{ background: 'rgb(244 63 94)' }} />60m+ = heavy</span>
                .
              </>
            ) : (
              <>
                La mediana es en minutos:{' '}
                <span className="inline-flex items-center gap-1"><span className="inline-block w-2 h-2 rounded-full" style={{ background: 'rgb(16 185 129)' }} />menos de 30m = rápido</span>{', '}
                <span className="inline-flex items-center gap-1"><span className="inline-block w-2 h-2 rounded-full" style={{ background: 'rgb(245 158 11)' }} />30-60m = típico</span>{', '}
                <span className="inline-flex items-center gap-1"><span className="inline-block w-2 h-2 rounded-full" style={{ background: 'rgb(244 63 94)' }} />60m+ = pesado</span>
                .
              </>
            )}
          </li>
          <li>
            {language === 'en'
              ? 'Open a crossing’s historical hour-by-hour pattern, then use its current-wait link to check the latest report.'
              : 'Abre el patrón histórico hora por hora de un cruce y usa su enlace de espera actual para consultar el último reporte.'}
          </li>
        </ul>
      </div>

      <div className="rounded-lg border border-slate-200 dark:border-gray-700 overflow-x-auto" role="region" aria-label={language === 'en' ? 'Best time by crossing' : 'Mejor hora por cruce'} tabIndex={0}>
        <table className="w-full min-w-[540px] text-sm">
          <thead className="bg-slate-50 dark:bg-gray-900 text-slate-600 dark:text-slate-300 text-[11px] uppercase tracking-wide">
            <tr>
              <th className="text-left px-3 py-2 font-medium">{language === 'en' ? 'Crossing' : 'Cruce'}</th>
              <th className="text-left px-3 py-2 font-medium">{language === 'en' ? 'State' : 'Estado'}</th>
              <th className="text-left px-3 py-2 font-medium">{language === 'en' ? 'Historical lightest hour' : 'Hora histórica más ligera'}</th>
              <th className="text-right px-3 py-2 font-medium">{language === 'en' ? 'Median (min)' : 'Mediana (min)'}</th>
              <th className="text-right px-3 py-2 font-medium hidden sm:table-cell">{language === 'en' ? 'Day avg' : 'Prom. día'}</th>
              <th className="px-3 py-2 font-medium">{language === 'en' ? 'Details' : 'Detalles'}</th>
            </tr>
          </thead>
          <tbody className="bg-white dark:bg-gray-900/40 divide-y divide-slate-200 dark:divide-gray-800">
            {rows.map((r) => (
              <tr key={r.crossing.port_number} className="hover:bg-slate-50 dark:hover:bg-gray-800/40">
                <td className="px-3 py-2 text-slate-900 dark:text-slate-100">
                  <Link to={`/best-time/${r.slug}/`} className="hover:underline">{r.crossing.name}</Link>
                </td>
                <td className="px-3 py-2 text-slate-600 dark:text-slate-400 text-xs">{r.crossing.state}</td>
                <td className="px-3 py-2 text-slate-900 dark:text-slate-100 tabular-nums">
                  {r.light ? `${formatHour12(r.light.hour, language)} · ${DAY_SHORT[language][r.day]}` : '—'}
                </td>
                <td className="px-3 py-2 text-right text-slate-900 dark:text-slate-100 tabular-nums">
                  {r.light?.median ?? '—'}
                </td>
                <td className="px-3 py-2 text-right text-slate-600 dark:text-slate-400 tabular-nums hidden sm:table-cell">
                  {r.dayMedian ?? '—'}
                </td>
                <td className="px-3 py-2 text-right">
                  <Link
                    to={`/best-time/${r.slug}/`}
                    className="text-emerald-700 dark:text-emerald-400 text-xs font-medium hover:underline"
                  >
                    {language === 'en' ? 'View →' : 'Ver →'}
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>


      <footer className="text-xs text-slate-500 border-t border-slate-200 dark:border-gray-700 pt-3 mt-6">
        {language === 'en' ? 'Source: ' : 'Fuente: '}
        <a href="https://bwt.cbp.gov/" className="underline" target="_blank" rel="noopener noreferrer">
          U.S. Customs and Border Protection
        </a>
      </footer>
    </div>
  );
}

export default function BestTime() {
  const { slug } = useParams();
  const [searchParams] = useSearchParams();
  const lane = normalizeLane(searchParams.get('lane'));
  const language = usePersistentLanguage();
  const [crossings, setCrossings] = useState([]);
  const [history, setHistory] = useState(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    return subscribeToBorderData(doc => {
      setCrossings(doc.crossings || []);
      setLoaded(true);
    });
  }, []);

  const { crossing, portToSlug, canonicalSlug } = useMemo(() => {
    if (!crossings.length) return { crossing: null, portToSlug: {}, canonicalSlug: slug };
    const { slugToPort, portToSlug } = buildSlugMap(crossings);
    const port = slugToPort[slug];
    const c = port ? crossings.find((x) => x.port_number === port) : null;
    return { crossing: c, portToSlug, canonicalSlug: c ? portToSlug[c.port_number] : slug };
  }, [crossings, slug]);

  // Never show the previous port's result while the next request is pending.
  const aggregate = history && history.slug === canonicalSlug ? history.data : null;

  useEffect(() => {
    if (!canonicalSlug || !crossing) return;
    let cancelled = false;
    fetch(`/data/aggregates/${canonicalSlug}.json`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => { if (!cancelled) setHistory({ slug: canonicalSlug, data }); })
      .catch(() => { if (!cancelled) setHistory(null); });
    return () => { cancelled = true; };
  }, [canonicalSlug, crossing]);

  useEffect(() => {
    if (!crossing) return;
    const title = bestTimeTitle(crossing.name, language === 'en' ? 'en' : 'es');
    const description = bestTimeDescription(crossing.name, aggregate, language);
    const url = `https://borderpulse.com/best-time/${canonicalSlug}/`;
    updatePageMeta({
      title,
      description,
      ogTitle: title,
      ogDescription: description,
      ogImage: `https://borderpulse.com/og/best-time/${canonicalSlug}.png`,
      ogUrl: url,
      canonical: url,
    });
    return () => resetPageMeta();
  }, [crossing, aggregate, language, canonicalSlug]);

  // Buckets are port-local; evaluate "today"/"now" in the port's timezone.
  const { day: today, hour: currentHour } = crossing ? nowInPortTz(crossing) : { day: new Date().getDay(), hour: new Date().getHours() };
  const todayLight = aggregate ? pickLightestHour(crossing, aggregate.by_hour, today) : null;
  const todayMedian = aggregate ? dayMedianFor(aggregate.by_hour, today) : null;

  const todayHours = useMemo(() => {
    if (!aggregate?.by_hour) return [];
    const map = new Map(aggregate.by_hour.filter((h) => h.day === today).map((h) => [h.hour, h]));
    const out = [];
    for (let h = 0; h < 24; h++) out.push(map.get(h) || { hour: h, day: today, median: null, samples: 0 });
    return out;
  }, [aggregate, today]);

  const max = useMemo(() => {
    if (!todayHours.length) return 0;
    return todayHours.reduce((acc, h) => (typeof h.median === 'number' && h.median > acc ? h.median : acc), 0);
  }, [todayHours]);

  const weekSummary = useMemo(() => {
    if (!aggregate?.by_hour) return [];
    return [0, 1, 2, 3, 4, 5, 6].map((d) => ({
      day: d,
      light: pickLightestHour(crossing, aggregate.by_hour, d),
      median: dayMedianFor(aggregate.by_hour, d),
    }));
  }, [aggregate, crossing]);

  const nearby = useMemo(() => {
    if (!crossing || !crossings.length) return [];
    return nearestCrossings(crossing, crossings, 3);
  }, [crossing, crossings]);

  const tools = useMemo(() => {
    if (!crossing) return [];
    const bySlug = Object.fromEntries(crossings.map(c => [portToSlug[c.port_number], c]));
    return planningLinks(crossing, canonicalSlug, bySlug, language);
  }, [crossing, canonicalSlug, crossings, portToSlug, language]);

  if (loaded && !crossing) {
    return <Navigate to="/" replace />;
  }

  if (!loaded || !crossing) {
    return (
      <div className="p-6 max-w-[900px] mx-auto">
        <div className="text-sm text-slate-500">{language === 'en' ? 'Loading…' : 'Cargando…'}</div>
      </div>
    );
  }

  return (
    <div className="p-3 sm:p-4 lg:p-6 max-w-[900px] mx-auto">
      <div className="mb-3">
        <Button asChild variant="ghost" size="sm" className="gap-1 min-h-11 -ml-2">
          <Link to="/">
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="text-xs">{language === 'en' ? 'All crossings' : 'Todos los cruces'}</span>
          </Link>
        </Button>
      </div>

      <header className="mb-5">
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
          {language === 'en'
            ? `Best time to cross ${crossing.name}`
            : `Mejor hora para cruzar ${crossing.name}`}
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-2">
          {language === 'en'
            ? `Based on the last 30 days of U.S. Customs and Border Protection wait time data at ${crossing.name}. Times reflect typical northbound standard-passenger waits by hour and day-of-week. Patterns shift around U.S. federal holidays.`
            : `Basado en los últimos 30 días de datos de tiempos de espera de U.S. Customs and Border Protection en ${crossing.name}. Los tiempos reflejan esperas típicas de auto estándar hacia EE.UU. por hora y día de la semana. Los patrones cambian en días festivos federales de EE.UU.`}
        </p>
      </header>

      {/* Historical answer for the port-local weekday, not the remaining day. */}
      <section data-testid="historical-hour-summary" className="mb-6 rounded-lg border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-900/20 p-4">
        <div className="flex items-center gap-2 mb-1">
          <Sparkles className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          <h2 className="text-sm font-semibold text-emerald-900 dark:text-emerald-200 uppercase tracking-wide">
            {language === 'en' ? `Historical lightest hour (${DAY_SHORT.en[today]})` : `Hora histórica más ligera (${DAY_SHORT.es[today]})`}
          </h2>
        </div>
        {todayLight ? (
          <>
            <div className="text-3xl font-bold text-emerald-900 dark:text-emerald-100">
              {formatHour12(todayLight.hour, language)}
            </div>
            <p className="text-sm text-emerald-800 dark:text-emerald-200 mt-1">
              {language === 'en'
                ? `Median wait at this hour: ${todayLight.median} min. Day average: ${todayMedian != null ? `${todayMedian} min` : 'n/a'}.`
                : `Mediana de espera a esta hora: ${todayLight.median} min. Promedio del día: ${todayMedian != null ? `${todayMedian} min` : 'n/d'}.`}
            </p>
          </>
        ) : (
          <p className="text-sm text-emerald-800 dark:text-emerald-200">
            {language === 'en'
              ? `No eligible historical hour for ${DAY_LABELS.en[today]}: samples may be insufficient or operating hours unverified.`
              : `Sin una hora histórica elegible para ${DAY_LABELS.es[today]}: puede faltar muestra suficiente u horario verificado.`}
          </p>
        )}
        <p className="text-xs text-emerald-900 dark:text-emerald-100 mt-3" data-testid="historical-hour-caveat">
          {language === 'en'
            ? 'Full-day historical pattern in this crossing’s local time. Full-day patterns include hours already passed; this is not a recommendation for the hours remaining today or a forecast.'
            : 'Patrón histórico de todo el día, en la hora local de este cruce. Los patrones de todo el día incluyen horas que ya pasaron; esto no es una recomendación para lo que queda de hoy ni un pronóstico.'}
        </p>
        {lane !== DEFAULT_LANE && (
          <p className="text-xs text-emerald-900 dark:text-emerald-100 mt-2" data-testid="best-time-lane-note">
            {language === 'en'
              ? `You selected ${laneLabel(lane, 'en')}. These patterns are standard-passenger history and do not describe that lane.`
              : `Elegiste ${laneLabel(lane, 'es')}. Estos patrones son del historial de auto estándar y no describen ese carril.`}
          </p>
        )}
        <div className="mt-3">
          <Link
            to={withLane(`/crossing/${canonicalSlug}/`, lane)}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-gray-700 bg-white dark:bg-gray-900/40 px-4 py-3 text-sm font-medium text-slate-900 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-gray-800 transition-colors"
          >
            <Clock className="w-4 h-4 text-emerald-600" />
            {language === 'en'
              ? `See current wait time at ${crossing.name}`
              : `Ver tiempo de espera actual en ${crossing.name}`}
            <ArrowLeft className="w-4 h-4 ml-1 rotate-180" />
          </Link>
        </div>
      </section>

      {/* Today's hour-by-hour */}
      <section className="mb-6">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-white uppercase tracking-wide mb-3">
          {language === 'en' ? `Historical waits by hour (${DAY_LABELS.en[today]})` : `Esperas históricas por hora (${DAY_LABELS.es[today]})`}
        </h2>
        <div className="rounded-lg border border-slate-200 dark:border-gray-700 bg-white dark:bg-gray-900/40 p-3 space-y-1.5">
          {todayHours.map((h) => (
            <HourBar
              key={h.hour}
              entry={h}
              max={max}
              lang={language}
              isCurrentHour={h.hour === currentHour}
              isLightestHour={todayLight && h.hour === todayLight.hour}
            />
          ))}
        </div>
        <div className="flex flex-wrap gap-3 mt-2 text-[10px] text-slate-500 dark:text-slate-400">
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            {language === 'en' ? 'Light, under 15 min' : 'Corta, menos de 15 min'}
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-amber-500" />
            {language === 'en' ? 'Moderate, 15 to 44 min' : 'Moderada, 15 a 44 min'}
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-rose-700" />
            {language === 'en' ? 'Heavy, 45 min or more' : 'Larga, 45 min o más'}
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-slate-300 dark:bg-gray-600" />
            {language === 'en' ? 'Not enough data' : 'Sin datos suficientes'}
          </span>
        </div>
      </section>

      <PortSponsor portNumber={crossing.port_number} placement={`best-time-${canonicalSlug}`} language={language} />

      {/* Week summary */}
      <section className="mb-6">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-white uppercase tracking-wide mb-3">
          {language === 'en' ? 'Historical lightest hour by weekday' : 'Hora histórica más ligera por día'}
        </h2>
        <div className="rounded-lg border border-slate-200 dark:border-gray-700 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 dark:bg-gray-900 text-slate-600 dark:text-slate-300 text-[11px] uppercase tracking-wide">
              <tr>
                <th className="text-left px-3 py-2 font-medium">{language === 'en' ? 'Day' : 'Día'}</th>
                <th className="text-left px-3 py-2 font-medium">{language === 'en' ? 'Lightest hour' : 'Hora más ligera'}</th>
                <th className="text-right px-3 py-2 font-medium">{language === 'en' ? 'Median (min)' : 'Mediana (min)'}</th>
                <th className="text-right px-3 py-2 font-medium hidden sm:table-cell">{language === 'en' ? 'Day avg (min)' : 'Prom. día (min)'}</th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-900/40 divide-y divide-slate-200 dark:divide-gray-800">
              {weekSummary.map((row) => (
                <tr key={row.day} className={row.day === today ? 'bg-emerald-50 dark:bg-emerald-900/10' : ''}>
                  <td className="px-3 py-2 text-slate-900 dark:text-slate-100">
                    {DAY_LABELS[language][row.day]}
                    {row.day === today && (
                      <span className="ml-1.5 text-xs text-emerald-800 dark:text-emerald-300">·{language === 'en' ? 'today' : 'hoy'}</span>
                    )}
                  </td>
                  <td className="px-3 py-2 text-slate-900 dark:text-slate-100">
                    {row.light ? formatHour12(row.light.hour, language) : '—'}
                  </td>
                  <td className="px-3 py-2 text-right text-slate-900 dark:text-slate-100 tabular-nums">
                    {row.light?.median ?? '—'}
                  </td>
                  <td className="px-3 py-2 text-right text-slate-900 dark:text-slate-100 tabular-nums hidden sm:table-cell">
                    {row.median ?? '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {tools.length > 0 && (
        <nav aria-label={language === 'es' ? 'Opciones para cruzar' : 'Crossing options'} className="mb-6">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            {language === 'es' ? 'Opciones para cruzar' : 'Crossing options'}
          </h2>
          <ul>
            {tools.map(({ path, label }) => (
              <li key={path}>
                <Link to={path} className="inline-flex min-h-11 items-center text-sm font-medium text-emerald-700 underline dark:text-emerald-300">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}

      {/* Nearby crossings */}
      {nearby.length > 0 && (
        <section className="mb-6">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white uppercase tracking-wide mb-3">
            {language === 'en' ? 'Compare nearby crossings' : 'Compara cruces cercanos'}
          </h2>
          <div className="space-y-2">
            {nearby.map(({ crossing: c }) => {
              const s = portToSlug[c.port_number];
              if (!s) return null;
              return (
                <Link
                  key={c.port_number}
                  to={`/best-time/${s}/`}
                  className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 dark:border-gray-700 bg-white dark:bg-gray-900/40 px-3 py-2 hover:bg-slate-50 dark:hover:bg-gray-800 transition-colors"
                >
                  <div className="text-sm font-medium text-slate-900 dark:text-slate-100">{c.name}</div>
                  <ArrowLeft className="w-4 h-4 text-slate-400 rotate-180" />
                </Link>
              );
            })}
          </div>
        </section>
      )}

      <footer className="text-xs text-slate-500 border-t border-slate-200 dark:border-gray-700 pt-3">
        {language === 'en' ? 'Source: ' : 'Fuente: '}
        <a href="https://bwt.cbp.gov/" className="underline" target="_blank" rel="noopener noreferrer">
          U.S. Customs and Border Protection
        </a>
        {language === 'en'
          ? ' · Patterns derived from 30-day rolling standard-passenger sample.'
          : ' · Patrones de auto estándar derivados de una muestra rotativa de 30 días.'}
      </footer>
      {GoogleAdBanner && !sponsorForPort(crossing.port_number) && (
        <Suspense fallback={null}><GoogleAdBanner language={language} /></Suspense>
      )}
    </div>
  );
}
