import React, { useEffect, useRef, useState } from 'react';
import { TrendingDown, TrendingUp } from 'lucide-react';
import { forecastCall, loadWaitForecast } from '@/lib/waitForecast';
import { standardPassengerWait } from '@/lib/standardPassengerWait';
import { FRESHNESS, freshnessOf } from '@/lib/trustState';
import { DEFAULT_LANE } from '@/lib/laneContext';
import { getPortTimezone } from '@/components/utils/crossingMeta';
import { track } from '@/lib/analytics';

// "Leave now or in an hour": a gated direction call for the standard lane,
// shown right under the live CBP answer. Renders nothing unless the crossing's
// own backtest earned the direction, the current reading is fresh, and the
// standard lane is the one being viewed. See src/lib/waitForecast.js.
const COPY = {
  en: {
    rising: {
      title: 'Next hour: likely to get longer',
      lead: 'Leaving now likely beats waiting an hour.',
      basis: (when, pct, n) => `At this hour on ${when}, with a similar standard car line, the wait here grew by 5 or more minutes within an hour in ${pct}% of ${n} past cases.`,
      accuracy: (pct, calls) => `In the last 4 weeks, when this page called a rise here, the line grew by 5 or more minutes ${pct}% of the time (${calls} calls).`,
    },
    easing: {
      title: 'Next hour: may ease',
      lead: 'If you can wait an hour, the line may be shorter.',
      basis: (when, pct, n) => `At this hour on ${when}, with a similar standard car line, the wait here dropped by 5 or more minutes within an hour in ${pct}% of ${n} past cases.`,
      accuracy: (pct, calls) => `In the last 4 weeks, when this page called easing here, the line dropped by 5 or more minutes ${pct}% of the time (${calls} calls).`,
    },
    weekdays: 'weekdays',
    weekends: 'weekends',
    chip: 'Estimate',
    label: 'From the CBP reports Border Pulse has stored, not a promise. The CBP report above comes first.',
    how: 'How accurate is this?',
    gate: 'It only appears at crossings where that rate is 60% or higher, and only for the standard car lane.',
  },
  es: {
    rising: {
      title: 'Próxima hora: probablemente aumente',
      lead: 'Salir ahora probablemente conviene más que esperar una hora.',
      basis: (when, pct, n) => `A esta hora en ${when}, con una fila de auto estándar parecida, la espera aquí subió 5 minutos o más en menos de una hora en el ${pct}% de ${n} casos anteriores.`,
      accuracy: (pct, calls) => `En las últimas 4 semanas, cuando esta página indicó un aumento aquí, la fila subió 5 minutos o más el ${pct}% de las veces (${calls} indicaciones).`,
    },
    easing: {
      title: 'Próxima hora: podría bajar',
      lead: 'Si puedes esperar una hora, la fila podría ser más corta.',
      basis: (when, pct, n) => `A esta hora en ${when}, con una fila de auto estándar parecida, la espera aquí bajó 5 minutos o más en menos de una hora en el ${pct}% de ${n} casos anteriores.`,
      accuracy: (pct, calls) => `En las últimas 4 semanas, cuando esta página indicó que bajaría aquí, la fila bajó 5 minutos o más el ${pct}% de las veces (${calls} indicaciones).`,
    },
    weekdays: 'días entre semana',
    weekends: 'fines de semana',
    chip: 'Estimación',
    label: 'Con los reportes de CBP que guarda Border Pulse, no es una promesa. El reporte de CBP de arriba va primero.',
    how: '¿Qué tan preciso es?',
    gate: 'Solo aparece en cruces donde ese porcentaje es de 60% o más, y solo para el carril de auto estándar.',
  },
};

const pct = (x) => Math.round(x * 100);

export default function WaitForecast({ crossing, slug, language, lane, snapshotAt }) {
  const [doc, setDoc] = useState(null);
  const ref = useRef(null);
  const viewed = useRef('');

  useEffect(() => {
    let cancelled = false;
    loadWaitForecast().then((d) => { if (!cancelled) setDoc(d); });
    return () => { cancelled = true; };
  }, []);

  const fresh = freshnessOf(snapshotAt).state === FRESHNESS.FRESH;
  const wait = standardPassengerWait(crossing);
  const call = lane === DEFAULT_LANE && fresh && wait != null
    ? forecastCall(doc?.crossings?.[slug], wait, getPortTimezone(crossing))
    : null;
  const viewKey = call ? `${slug}:${call.direction}` : '';

  // One view event per crossing and direction, once at least half the card
  // has been on screen. Falls back to "rendered" where the observer is absent.
  useEffect(() => {
    const node = ref.current;
    if (!viewKey || !node || viewed.current === viewKey) return undefined;
    const fire = () => {
      if (viewed.current === viewKey) return;
      viewed.current = viewKey;
      track('wait-forecast-view', { slug, direction: call.direction });
    };
    if (typeof window === 'undefined' || !window.IntersectionObserver) { fire(); return undefined; }
    const observer = new window.IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) { fire(); observer.disconnect(); }
    }, { threshold: 0.5 });
    observer.observe(node);
    return () => observer.disconnect();
  }, [viewKey, slug, call?.direction]);

  if (!call) return null;
  const t = COPY[language === 'es' ? 'es' : 'en'];
  const c = t[call.direction];
  const Icon = call.direction === 'rising' ? TrendingUp : TrendingDown;
  const tone = call.direction === 'rising'
    ? 'border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/40'
    : 'border-emerald-200 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-950/40';

  return (
    <section
      ref={ref}
      data-testid="wait-forecast"
      data-direction={call.direction}
      aria-labelledby="wait-forecast-title"
      className={`mt-3 rounded-xl border px-3 pb-1 pt-2.5 ${tone}`}
    >
      <div className="flex items-start justify-between gap-2">
        <h2 id="wait-forecast-title" className="flex min-w-0 items-center gap-1.5 text-sm font-bold text-slate-900 dark:text-slate-100">
          <Icon aria-hidden="true" className="h-4 w-4 shrink-0" />
          <span>{c.title}</span>
        </h2>
        <span className="shrink-0 rounded-full border border-slate-400 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-slate-700 dark:border-slate-500 dark:text-slate-200">{t.chip}</span>
      </div>
      <p className="mt-1 text-sm text-slate-900 dark:text-slate-100">{c.lead}</p>
      <p className="mt-0.5 text-xs text-slate-700 dark:text-slate-300">{t.label}</p>
      <details
        className="text-xs text-slate-700 dark:text-slate-300"
        onToggle={(e) => { if (e.currentTarget.open) track('wait-forecast-expand', { slug, direction: call.direction }); }}
      >
        <summary className="inline-flex min-h-11 cursor-pointer items-center underline underline-offset-2">{t.how}</summary>
        <p className="leading-relaxed">{c.basis(call.weekend ? t.weekends : t.weekdays, pct(call.agreement), call.cases)}</p>
        <p className="mb-2 mt-1 leading-relaxed">{c.accuracy(pct(call.backtest.precision), call.backtest.calls)} {t.gate}</p>
      </details>
    </section>
  );
}
