import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Car, ChevronRight, Footprints } from 'lucide-react';
import { DEFAULT_LANE, LOCAL_LANES, laneLabel, withLane } from '@/lib/laneContext';
import { availableLaneWait } from '@/lib/crossingAvailability';
import { FRESHNESS, freshnessOf, fetchLabel, reportTimeLabel } from '@/lib/trustState';
import { reportAge, olderReportNote } from '@/lib/reportAge';
import { WAIT_STATUS, waitStatusKey, statusLabel } from '@/lib/waitStatus';
import { isSparseCell } from '@/lib/aggregates';
import { pickLightestHour } from '@/lib/recommendations';
import { formatHourLabel, weekdayPlural } from '@/lib/reportCities';
import { getOperationalNotice, getPortStatus, getPortTimezone, nowInPortTz } from '@/components/utils/crossingMeta';
import { laneReport, missingWaitReason } from '@/lib/laneState';
import { track } from '@/lib/analytics';

// The answer, first: one card with the wait for the lane being viewed, how it
// compares with a usual day, when CBP reported it, and every other lane one
// tap away. Used at the top of /crossing/:slug and /cruce/:slug.
//
// The test ids (border-crossing-card, primary-lane, primary-wait,
// cbp-report-time, snapshot-freshness) are the same contract the dashboard
// card carries, so the report-time and lane checks cover both.

const WEEKDAY = {
  en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  es: ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'],
};

// Within this many minutes of the usual figure reads as "about usual".
const USUAL_BAND_MINUTES = 10;

const EXTRA_LANES = [
  { key: 'pedestrian_ready', en: 'Pedestrian Ready', es: 'Peatones Ready' },
];

function usualSentence(usual, language) {
  const es = language === 'es';
  const gap = Math.abs(usual.delta);
  if (usual.scope === 'hour') {
    const day = WEEKDAY[es ? 'es' : 'en'][usual.day];
    const hour = formatHourLabel(usual.hour, language);
    if (gap < USUAL_BAND_MINUTES) return es ? `Cerca de lo normal para un ${day} a las ${hour}` : `About usual for a ${day} at ${hour}`;
    if (usual.delta > 0) return es ? `${gap} min más que un ${day} normal a las ${hour}` : `${gap} min longer than a usual ${day} at ${hour}`;
    return es ? `${gap} min menos que un ${day} normal a las ${hour}` : `${gap} min shorter than a usual ${day} at ${hour}`;
  }
  const median = usual.median;
  if (gap < USUAL_BAND_MINUTES) return es ? `Cerca de la mediana de 30 días de este cruce (${median} min)` : `About this crossing's 30-day median (${median} min)`;
  if (usual.delta > 0) return es ? `${gap} min arriba de la mediana de 30 días de este cruce (${median} min)` : `${gap} min above this crossing's 30-day median (${median} min)`;
  return es ? `${gap} min abajo de la mediana de 30 días de este cruce (${median} min)` : `${gap} min below this crossing's 30-day median (${median} min)`;
}

export default function AnswerCard({
  crossing,
  slug,
  language = 'en',
  lane = DEFAULT_LANE,
  onLaneChange,
  snapshotAt = null,
  aggregate = null,
  sourceUrl = 'https://bwt.cbp.gov/',
  children = null,
}) {
  const es = language === 'es';
  const lanes = crossing.lanes || {};
  const timeZone = getPortTimezone(crossing);
  const closed = getPortStatus(crossing) === 'closed';
  // A page left open keeps counting: "checked 4 min ago" and the older-report
  // flag follow the clock between data refreshes, which come every 5 minutes.
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const tick = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(tick);
  }, []);
  const wait = availableLaneWait(crossing, lane);
  const age = wait != null ? reportAge(lanes[lane]?.update_time, timeZone, now) : null;
  const older = Boolean(age?.older);
  const status = WAIT_STATUS[waitStatusKey(wait, { older })];
  const freshness = freshnessOf(snapshotAt, now);
  const isStandard = lane === DEFAULT_LANE;

  // 30-day history is for the standard car lane only, so the comparison is too.
  const usual = useMemo(() => {
    if (!isStandard || wait == null || older) return null;
    const byHour = aggregate?.by_hour;
    if (!Array.isArray(byHour) || !byHour.length) return null;
    const { day, hour } = nowInPortTz(crossing);
    const entry = byHour.find((row) => row.day === day && row.hour === hour);
    if (entry && !isSparseCell(entry)) return { scope: 'hour', delta: wait - entry.median, median: entry.median, day, hour };
    if (typeof aggregate?.overall_median === 'number') return { scope: 'overall', delta: wait - aggregate.overall_median, median: aggregate.overall_median };
    return null;
  }, [aggregate, crossing, isStandard, older, wait]);

  const lightest = useMemo(() => {
    const byHour = aggregate?.by_hour;
    if (!Array.isArray(byHour) || !byHour.length) return null;
    const { day } = nowInPortTz(crossing);
    const best = pickLightestHour(crossing, byHour, day);
    return best ? { day, hour: best.hour, median: best.median } : null;
  }, [aggregate, crossing]);

  const rows = [
    ...LOCAL_LANES.map((item) => ({ key: item.key, label: es ? item.es : item.en, selectable: true })),
    ...EXTRA_LANES.map((item) => ({ key: item.key, label: es ? item.es : item.en, selectable: false })),
  ].filter((row) => {
    if (row.key === lane) return true;
    if (!row.selectable) return availableLaneWait(crossing, row.key) != null;
    return laneReport(crossing, row.key).exists;
  });

  const notice = getOperationalNotice(crossing);
  const bestTimeHref = withLane(`/best-time/${slug}/`, lane);
  const waitMeta = wait == null
    ? (es ? 'No hay tiempo actual reportado' : 'No current wait time reported')
    : (es ? 'Espera reportada' : 'Reported wait');

  return (
    <section
      data-testid="border-crossing-card"
      data-port-number={crossing.port_number}
      aria-label={es ? 'Espera actual' : 'Current wait'}
      className="bp-result-enter rounded-2xl border border-slate-200 bg-white px-4 pb-1 pt-3.5 shadow-xs dark:border-slate-700 dark:bg-slate-900"
    >
      <div className="flex items-start justify-between gap-3">
        <p className="min-w-0 text-[13px] font-semibold leading-5 text-slate-700 dark:text-slate-200">
          <span data-testid="primary-lane">{laneLabel(lane, language)}</span>
          <span aria-hidden="true"> · </span>
          <span>{waitMeta}</span>
        </p>
        {closed ? (
          <span className="shrink-0 rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-bold text-rose-900 dark:bg-rose-900/60 dark:text-rose-100">
            {es ? 'Cerrado ahora' : 'Closed now'}
          </span>
        ) : (
          <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold ${status.chip}`}>
            {statusLabel(status, language)}
          </span>
        )}
      </div>

      <div className="mt-1 flex items-baseline gap-2">
        <span data-testid="primary-wait" className={`text-[84px] font-extrabold leading-[84px] tracking-[-3px] tabular-nums ${status.text}`}>
          {wait == null ? '—' : wait}
        </span>
        <span className="text-[22px] font-bold text-slate-700 dark:text-slate-200">
          {wait == null ? (es ? 'sin reporte' : 'not reported') : 'min'}
        </span>
      </div>

      {/* The line is held open while the 30-day history loads, so the lanes and buttons below
          do not move down when the sentence arrives. */}
      {isStandard && wait != null && !older && (
        <p className="mt-1 min-h-5 text-sm leading-5 text-slate-700 dark:text-slate-200" data-testid={usual ? 'usual-comparison' : undefined}>
          {usual ? usualSentence(usual, language) : null}
        </p>
      )}

      {older && (
        <p data-testid="older-report" className="mt-2 rounded-lg bg-slate-100 px-3 py-2 text-[13px] leading-5 text-slate-800 dark:bg-slate-800 dark:text-slate-100">
          {olderReportNote(lanes[lane]?.update_time, age, language)}
        </p>
      )}

      <div className="mt-2 flex items-start gap-2">
        <span
          aria-hidden="true"
          className={`mt-[7px] h-2 w-2 shrink-0 rounded-full ${freshness.state === FRESHNESS.FRESH && !older ? 'bg-emerald-600 dark:bg-emerald-400' : 'bg-slate-400'}`}
        />
        <p className="min-w-0 text-[13px] leading-5 text-slate-600 dark:text-slate-300">
          {wait != null && (
            <>
              <span data-testid="cbp-report-time" className="break-words font-medium text-slate-800 dark:text-slate-100">
                {reportTimeLabel(lanes[lane]?.update_time, language)}
              </span>
              <span aria-hidden="true"> · </span>
            </>
          )}
          <span data-testid="snapshot-freshness" className={freshness.state === FRESHNESS.STALE ? 'font-medium text-amber-700 dark:text-amber-400' : undefined}>
            {fetchLabel(freshness.state, freshness.age, language)}
          </span>
          <span aria-hidden="true"> · </span>
          <a href={sourceUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
            {es ? 'Fuente: CBP' : 'Source: CBP'}
          </a>
        </p>
      </div>

      {children}

      {notice && (
        <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[13px] leading-5 text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100">
          <span className="font-semibold">{es ? 'Aviso de CBP (en inglés): ' : 'CBP notice: '}</span>
          {notice}
        </p>
      )}

      <div role="group" aria-label={es ? 'Tu carril' : 'Your lane'} className="mt-3 border-t border-slate-200 dark:border-slate-700">
        {rows.map((row) => {
          const rowWait = availableLaneWait(crossing, row.key);
          const rowOlder = rowWait != null && Boolean(reportAge(lanes[row.key]?.update_time, timeZone, now)?.older);
          const rowStatus = WAIT_STATUS[waitStatusKey(rowWait, { older: rowOlder })];
          const open = lanes[row.key]?.lanes_open;
          const selected = row.key === lane;
          const Icon = row.key.startsWith('pedestrian') ? Footprints : Car;
          const body = (
            <>
              <span
                aria-hidden="true"
                className={!row.selectable
                  ? 'mx-1 h-2 w-2 rounded-full bg-slate-300 dark:bg-slate-600'
                  : selected
                    ? 'h-4 w-4 rounded-full border-[5px] border-slate-900 dark:border-white'
                    : 'h-4 w-4 rounded-full border-[1.5px] border-slate-400'}
              />
              <span className="flex min-w-0 items-center gap-1.5">
                <Icon aria-hidden="true" className="h-4 w-4 shrink-0 text-slate-500 dark:text-slate-400" />
                <span className={`min-w-0 leading-tight ${selected ? 'font-bold' : ''}`}>{row.label}</span>
              </span>
              <span className={`whitespace-nowrap text-right tabular-nums ${rowWait == null ? 'text-[13px] text-slate-600 dark:text-slate-300' : `font-extrabold ${rowStatus.text}`}`}>
                {rowWait == null ? missingWaitReason(crossing, row.key, language) : `${rowWait} min`}
              </span>
              <span className="whitespace-nowrap text-right text-xs text-slate-600 dark:text-slate-300">
                {rowWait != null && rowOlder
                  ? (es ? 'anterior' : 'older')
                  : rowWait != null && typeof open === 'number' ? `${open} ${es ? (open === 1 ? 'abierta' : 'abiertas') : 'open'}` : ''}
              </span>
            </>
          );
          const rowClass = 'grid min-h-11 w-full grid-cols-[24px_minmax(0,1fr)_auto_62px] items-center gap-x-1 border-b border-slate-100 py-1 text-left text-sm text-slate-900 last:border-b-0 dark:border-slate-800 dark:text-slate-100';
          return row.selectable ? (
            <button
              key={row.key}
              type="button"
              data-lane-option={row.key}
              aria-pressed={selected}
              onClick={() => onLaneChange?.(row.key)}
              className={`${rowClass} hover:bg-slate-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-emerald-600 dark:hover:bg-slate-800`}
            >
              {body}
            </button>
          ) : (
            <div key={row.key} data-lane-info={row.key} className={rowClass}>{body}</div>
          );
        })}
      </div>

      <Link
        to={bestTimeHref}
        onClick={() => track('best-time-open', { slug, source: 'answer-card' })}
        className="flex min-h-14 items-center justify-between gap-3 border-t border-slate-200 py-2 text-[13px] leading-5 text-slate-800 sm:min-h-11 dark:border-slate-700 dark:text-slate-100"
      >
        <span className="min-w-0">
          {lightest
            ? (es
              ? <>Menos línea los {weekdayPlural(lightest.day, 'es')}: <strong>{formatHourLabel(lightest.hour, 'es')}</strong>, mediana {lightest.median} min. Es historial, no pronóstico.</>
              : <>Lightest on {weekdayPlural(lightest.day, 'en')}: around <strong>{formatHourLabel(lightest.hour, 'en')}</strong>, {lightest.median} min median. History, not a forecast.</>)
            : (es ? 'Patrón por hora de los últimos 30 días' : 'Hour by hour, from the last 30 days')}
        </span>
        <span className="flex shrink-0 items-center font-bold text-emerald-800 dark:text-emerald-300">
          {es ? 'Mejor hora' : 'Best times'}<ChevronRight aria-hidden="true" className="h-4 w-4" />
        </span>
      </Link>
    </section>
  );
}
