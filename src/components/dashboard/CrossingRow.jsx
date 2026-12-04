import React from 'react';
import { Link } from 'react-router-dom';
import { Camera, ChevronRight, Star } from 'lucide-react';
import { withLane } from '@/lib/laneContext';
import { availableLaneWait } from '@/lib/crossingAvailability';
import { reportAge } from '@/lib/reportAge';
import { WAIT_STATUS, waitStatusKey } from '@/lib/waitStatus';
import { missingWaitReason } from '@/lib/laneState';
import { getPortTimezone } from '@/components/utils/crossingMeta';
import { track } from '@/lib/analytics';
import { cbpClock } from '@/lib/cbpClock';
import { cameraSourceFor } from '@/lib/cameras';

const shortClock = (updateTime, language) => String(cbpClock(updateTime || '', language)).replace(/^\s*at\s+/i, '').trim();

// One crossing on one line: save it, read its wait, open it. The wait is for
// the lane being viewed and carries CBP's own report clock; a report whose
// clock is hours old is greyed and named as older (src/lib/reportAge.js).
export default function CrossingRow({
  crossing, slug, label, lane, language = 'en', crossingBase = '/crossing',
  saved = false, onToggleSaved = null, source = 'directory', note = null,
}) {
  const es = language === 'es';
  const wait = availableLaneWait(crossing, lane);
  const report = crossing.lanes?.[lane];
  const older = wait != null && Boolean(reportAge(report?.update_time, getPortTimezone(crossing))?.older);
  const status = WAIT_STATUS[waitStatusKey(wait, { older })];
  const clock = shortClock(report?.update_time, language);
  const detail = wait == null
    ? missingWaitReason(crossing, lane, language)
    : older
      // The word that matters leads: a phone cuts this line off after about 30 characters.
      ? (es ? `Reporte anterior · CBP ${clock}` : `Older report · CBP ${clock}`)
      : clock ? `CBP ${clock}` : (es ? 'Hora de CBP no disponible' : 'CBP time unavailable');
  const name = label || crossing.name;
  return (
    <li data-testid="crossing-row" data-port-number={crossing.port_number} className="flex min-h-14 items-stretch border-b border-slate-100 last:border-b-0 dark:border-slate-800">
      {onToggleSaved && (
        <button
          type="button"
          onClick={() => onToggleSaved(crossing.port_number)}
          aria-label={saved
            ? (es ? `Quitar ${name} de mis cruces` : `Remove ${name} from my crossings`)
            : (es ? `Guardar ${name} como mi cruce` : `Save ${name} as my crossing`)}
          aria-pressed={saved}
          className="-ml-2 flex w-11 shrink-0 items-center justify-center rounded-md text-slate-500 hover:text-slate-900 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-emerald-600 dark:text-slate-400 dark:hover:text-white"
        >
          <Star aria-hidden="true" className={`h-5 w-5 ${saved ? 'fill-amber-400 text-amber-500' : ''}`} />
        </button>
      )}
      <Link
        to={withLane(`${crossingBase}/${slug}/`, lane)}
        onClick={() => track('crossing-open', { slug, source, direction: 'northbound' })}
        className="flex min-w-0 flex-1 items-center justify-between gap-3 py-2 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-emerald-600"
      >
        <span className="min-w-0">
          <span className="block truncate text-[15px] font-semibold text-slate-900 dark:text-white">{name}</span>
          <span className="block truncate text-xs text-slate-600 dark:text-slate-300">{note ? `${note} · ${detail}` : detail}</span>
        </span>
        <span className="flex shrink-0 items-center gap-1">
          {wait == null
            ? <span className="text-sm text-slate-500 dark:text-slate-400">—</span>
            : <span className={`text-lg font-extrabold tabular-nums ${status.text}`}>{wait} min</span>}
          <ChevronRight aria-hidden="true" className="h-4 w-4 text-slate-400" />
        </span>
      </Link>
      {/* Crossings with public cameras keep a one-tap way to them, as the cards
          before the 2026-12-01 redesign did ("View cameras"). */}
      {cameraSourceFor(crossing.port_number) && (
        <Link
          to={withLane(`${crossingBase}/${slug}/#cameras`, lane)}
          onClick={() => track('crossing-open', { slug, source: `${source}-cameras`, direction: 'northbound' })}
          aria-label={es ? `Ver cámaras: ${name}` : `View cameras: ${name}`}
          title={es ? 'Ver cámaras' : 'View cameras'}
          className="-mr-2 flex w-11 shrink-0 items-center justify-center rounded-md text-emerald-700 hover:text-emerald-900 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-emerald-600 dark:text-emerald-400 dark:hover:text-emerald-200"
        >
          <Camera aria-hidden="true" className="h-5 w-5" />
        </Link>
      )}
    </li>
  );
}
