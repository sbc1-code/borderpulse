import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import CrossingRow from '@/components/dashboard/CrossingRow';
import { groupCrossings, STATE_NAMES } from '@/lib/crossingDirectory';
import { bridgeCameraGuide, waitComparison } from '@/lib/cityShortcuts';

function CameraLink({ city, language }) {
  const guide = bridgeCameraGuide(city?.id, language);
  return guide ? (
    <Link to={guide.href} className="flex min-h-11 items-center px-4 text-sm font-medium text-emerald-800 underline dark:text-emerald-300">
      {guide.label}
    </Link>
  ) : null;
}

// Home, by city: every crossing in the feed on one line each, grouped by
// state and by the city people cross from. No per-row requests; everything
// shown is already in the feed.
export default function CrossingDirectory({
  crossings, portToSlug, lane, language = 'en', crossingBase = '/crossing',
  favoritesSet, onToggleSaved, afterFirstState = null,
}) {
  const es = language === 'es';
  const states = useMemo(() => groupCrossings(crossings, portToSlug), [crossings, portToSlug]);
  return (
    <div id="crossing-results" data-testid="crossing-directory">
      {states.map(({ state, groups }, index) => (
        <React.Fragment key={state}>
          <section aria-labelledby={`state-${state}`} className="mb-4">
            <h3 id={`state-${state}`} className="mb-1.5 text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              {STATE_NAMES[state]?.[es ? 'es' : 'en'] || state}
            </h3>
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900">
              {groups.map(({ city, rows }) => (
                <div key={city?.id || 'other'} className="border-b border-slate-200 last:border-b-0 dark:border-slate-700">
                  {city ? (
                    <Link
                      to={`/${es ? 'ciudad' : 'city'}/${city.id}/`}
                      className="flex min-h-11 items-center justify-between gap-3 bg-slate-50 px-4 text-sm dark:bg-slate-800/60"
                    >
                      <span className="min-w-0">
                        <span className="font-bold text-slate-900 dark:text-white">{city.name}</span>
                        <span className="text-slate-600 dark:text-slate-300"> · {city.from[es ? 'es' : 'en']}</span>
                        {waitComparison(city.id, language) && (
                          <span className="block text-xs text-slate-600 dark:text-slate-300">
                            {es ? 'Compara las filas de ' : 'Compare wait times for '}{waitComparison(city.id, language)}
                          </span>
                        )}
                      </span>
                      <span className="flex shrink-0 items-center text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                        {es ? `${city.term.charAt(0).toUpperCase()}${city.term.slice(1)} hoy` : 'City report'}
                        <ChevronRight aria-hidden="true" className="h-4 w-4" />
                      </span>
                    </Link>
                  ) : groups.length > 1 && (
                    <p className="flex min-h-9 items-center bg-slate-50 px-4 text-xs font-semibold text-slate-700 dark:bg-slate-800/60 dark:text-slate-200">
                      {es ? `Más en ${STATE_NAMES[state]?.es || state}` : `More in ${STATE_NAMES[state]?.en || state}`}
                    </p>
                  )}
                  <ul className="px-4">
                    {rows.map((row) => (
                      <CrossingRow
                        key={row.slug}
                        crossing={row.crossing}
                        slug={row.slug}
                        label={row.label}
                        lane={lane}
                        language={language}
                        crossingBase={crossingBase}
                        saved={favoritesSet?.has(row.crossing.port_number)}
                        onToggleSaved={onToggleSaved}
                      />
                    ))}
                  </ul>
                  <CameraLink city={city} language={language} />
                </div>
              ))}
            </div>
          </section>
          {index === 0 && afterFirstState}
        </React.Fragment>
      ))}
    </div>
  );
}
