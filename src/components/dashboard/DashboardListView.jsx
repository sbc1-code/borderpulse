import React, { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { Star } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import ExchangeRateWidget from '@/components/dashboard/ExchangeRateWidget';
import BorderCrossingCard from '@/components/dashboard/BorderCrossingCard';
import DashboardSummaryDisclosure from '@/components/dashboard/DashboardSummaryDisclosure';
import LocalCrossingComparison from '@/components/dashboard/LocalCrossingComparison';
import DashboardCameras from '@/components/dashboard/DashboardCameras';
import { laneLabel } from '@/lib/laneContext';
import { availableLaneWait } from '@/lib/crossingAvailability';
import { nearestCrossings } from '@/lib/geo';
import { track } from '@/lib/analytics';
import styles from '@/pages/Dashboard.module.css';

const StatsOverview = React.lazy(() => import('@/components/dashboard/StatsOverview').catch(() => ({
  default: ({ language }) => <p role="status" className="text-xs text-slate-600 dark:text-slate-300">{language === 'es' ? 'Resumen no disponible. Recarga la página para reintentar.' : 'Summary unavailable. Reload the page to retry.'}</p>
})));

// The detailed list view of the home page (?display=list): local comparison,
// cameras, regional summary, one card per crossing, exchange rate and stats.
// Moved out of Dashboard.jsx unchanged so the default by-city view does not
// download it; the dashboard renders it on demand.

// Phones get the collapsed card list; the border spine is the orientation
// layer there. Matches Tailwind's `sm` breakpoint.
function useIsNarrow(breakpoint = 640) {
  const [narrow, setNarrow] = useState(
    () => (typeof window !== 'undefined' ? window.innerWidth < breakpoint : false)
  );
  useEffect(() => {
    const mq = window.matchMedia(`(max-width: ${breakpoint - 1}px)`);
    const onChange = (e) => setNarrow(e.matches);
    setNarrow(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [breakpoint]);
  return narrow;
}


export default function DashboardListView({
  state, lane, language, direction, corridor, region, search, crossingBase, portToSlug,
  filteredCrossings, sortedCrossings, favoritesSet, onToggleFavorite, onLaneChange,
  selectedPort, viewButtons, onPresentationChange, regionLabel, regionName,
  showWithoutCurrentWaits, onShowWithoutCurrentWaits, focusedPort, onFocusPort,
}) {
  const es = language === 'es';
  const [showAllCards, setShowAllCards] = useState(false);
  const [typicalByPort, setTypicalByPort] = useState(null);

  // 30-day medians for the ghost "typical" tick. One 8.6 KB request for all
  // ranked crossings, deliberately not 42 per-crossing aggregate fetches.
  useEffect(() => {
    let cancelled = false;
    fetch('/data/rankings.json')
      .then((r) => (r.ok ? r.json() : null))
      .then((doc) => {
        if (cancelled || !doc?.crossings) return;
        const byPort = {};
        for (const c of doc.crossings) {
          if (typeof c.overall_median === 'number') byPort[c.port_number] = c.overall_median;
        }
        setTypicalByPort(byPort);
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);

  const reportingCrossings = useMemo(
    () => sortedCrossings.filter((c) => availableLaneWait(c, lane) != null),
    [sortedCrossings, lane],
  );
  const offlineCrossings = useMemo(
    () => sortedCrossings.filter((c) => availableLaneWait(c, lane) == null),
    [sortedCrossings, lane],
  );
  const visibleCrossings = showWithoutCurrentWaits ? sortedCrossings : reportingCrossings;

  // On phones the full card list is ~18,000px of scroll AND one aggregate
  // fetch per card (BorderCrossingCard fetches its own). The spine above is
  // the orientation layer, so default to favorites + nearest + the heaviest
  // few and let the user opt into the rest.
  const isNarrow = useIsNarrow();
  const nearestPorts = useMemo(() => {
    if (!isNarrow) return [];
    let coords = null;
    try {
      const raw = localStorage.getItem('borderPulse_geoCoords');
      if (raw) coords = JSON.parse(raw);
    } catch { /* ignore malformed */ }
    if (!coords || typeof coords.lat !== 'number') return [];
    const self = { port_number: '__me__', lat: coords.lat, lng: coords.lng };
    return nearestCrossings(self, sortedCrossings, 3).map((n) => n.crossing.port_number);
  }, [isNarrow, sortedCrossings]);

  const cardCrossings = useMemo(() => {
    if (!isNarrow || showAllCards) return visibleCrossings;
    const keep = new Set(nearestPorts);
    if (focusedPort) keep.add(focusedPort);
    if (selectedPort) keep.add(selectedPort);
    const picked = visibleCrossings.filter(
      (c) => favoritesSet.has(c.port_number) || keep.has(c.port_number)
    );
    for (const c of visibleCrossings) {
      if (picked.length >= 5) break;
      if (!picked.includes(c)) picked.push(c);
    }
    return picked;
  }, [isNarrow, showAllCards, visibleCrossings, favoritesSet, nearestPorts, focusedPort, selectedPort]);

  const hiddenCardCount = visibleCrossings.length - cardCrossings.length;

  // Tapping a tick pins that crossing's card and scrolls to it.
  const handleTickSelect = useCallback((portNumber) => {
    onFocusPort(portNumber);
    track('borderline-select', { port: portNumber });
    requestAnimationFrame(() => {
      const el = document.getElementById(`crossing-${portNumber}`);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  }, []);


  return (
    <>
          <LocalCrossingComparison lane={lane} onLaneChange={onLaneChange} crossings={state.crossings} corridorId={corridor} portToSlug={portToSlug} fetchedAt={state.fetchedAt} language={language} />
          <div className="flex items-center justify-between gap-3 mb-3">
            <div role="group" aria-label={language === 'es' ? 'Vista de cruces' : 'Crossing view'} className="flex gap-1">
              {viewButtons.map((item) => (
                <Button key={item.id} variant={item.id === 'list' ? 'default' : 'outline'} className="min-h-11" size="sm" aria-pressed={item.id === 'list'} onClick={() => onPresentationChange(item.id)}>{es ? item.es : item.en}</Button>
              ))}
            </div>
          </div>
          <>
          <p className="mb-2 text-xs text-slate-600 dark:text-slate-300">{language === 'es' ? 'Últimos reportes por cruce' : 'Latest reports by crossing'}</p>
          <div className={styles.extras}>
          <DashboardCameras crossings={state.crossings} language={language} corridorId={corridor} />
          <DashboardSummaryDisclosure
            crossings={filteredCrossings}
            lane={lane}
            success={state.success}
            fromFallback={state.fromFallback}
            fetchedAt={state.fetchedAt}
            direction={direction}
            language={language}
            regionLabel={regionLabel}
            favoritesSet={favoritesSet}
            typicalByPort={typicalByPort}
            focusedPort={focusedPort}
            onSelect={handleTickSelect}
          />
          </div>

          {/* Wait list (left) + sidebar (right): stats + USD/MXN + alert banner. */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 lg:gap-6 mb-6">
            <div className="xl:col-span-9">
              {sortedCrossings.length > 0 && (
                <div className="flex items-center justify-between gap-3 mb-2">
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    {language === 'en'
                      ? `Showing ${cardCrossings.length} of ${reportingCrossings.length + offlineCrossings.length}`
                      : `Mostrando ${cardCrossings.length} de ${reportingCrossings.length + offlineCrossings.length}`}
                    {regionName && ` · ${regionName}`}
                    {search && ` · "${search}"`}
                  </p>
                  {offlineCrossings.length > 0 && (
                    <button
                      aria-expanded={showWithoutCurrentWaits}
                      aria-controls="crossing-results"
                      onClick={() => onShowWithoutCurrentWaits((value) => !value)}
                      className="self-start min-h-11 py-2 text-left text-xs text-slate-600 underline decoration-dotted hover:text-slate-900 dark:text-slate-300 dark:hover:text-white sm:self-auto sm:text-right"
                    >
                      {showWithoutCurrentWaits
                        ? (language === 'en'
                          ? `Hide ${offlineCrossings.length} without current waits`
                          : `Ocultar ${offlineCrossings.length} sin tiempo actual`)
                        : (language === 'en'
                          ? `Show ${offlineCrossings.length} without current waits`
                          : `Mostrar ${offlineCrossings.length} sin tiempo actual`)}
                    </button>
                  )}
                </div>
              )}
              {visibleCrossings.length === 0 ? (
                <Card id="crossing-results" className="border-dashed">
                  <CardContent className="p-8 text-center text-sm text-slate-500">
                    {state.unavailable && state.crossings.length === 0
                      ? (language === 'en'
                        ? 'Reports could not load. No waits are shown.'
                        : 'No cargaron los reportes. No se muestran esperas.')
                      : offlineCrossings.length > 0
                      ? (language === 'en'
                        ? 'Matching crossings have no current published wait times. Show them to open their reports.'
                        : 'Los cruces encontrados no tienen tiempos actuales publicados. Muéstralos para abrir sus reportes.')
                      : search
                        ? (language === 'en'
                          ? `No crossings match "${search}". Try a different name or clear the search.`
                          : `No hay cruces que coincidan con "${search}". Intenta otro nombre o limpia la búsqueda.`)
                        : (language === 'en'
                          ? 'No crossings in this region right now.'
                          : 'No hay cruces en esta región ahora.')}
                  </CardContent>
                </Card>
              ) : (
                <div id="crossing-results">
                  {(() => {
                    const favCrossings = cardCrossings.filter((c) => favoritesSet.has(c.port_number));
                    const restCrossings = cardCrossings.filter((c) => !favoritesSet.has(c.port_number));
                    // Insert the compact "Get Alerted" banner after the first batch of cards
                    // so the first wait card is above the fold while the alert CTA still has prominence.
                    const INTERSTITIAL_AFTER = 6;
                    const restBeforeAlert = restCrossings.slice(0, INTERSTITIAL_AFTER);
                    const restAfterAlert = restCrossings.slice(INTERSTITIAL_AFTER);
                    return (
                      <>
                        {favCrossings.length > 0 && (
                          <>
                            <div className="flex items-center gap-2 mb-2 mt-1">
                              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                              <span className="text-xs font-medium text-slate-700 dark:text-slate-200">
                                {language === 'en' ? 'Favorites' : 'Favoritos'}
                              </span>
                              <div className="flex-1 h-px bg-slate-200" />
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 2xl:grid-cols-3 gap-3 sm:gap-4 mb-4">
                              {favCrossings.map((crossing, idx) => (
                                <div
                                  key={crossing.id || crossing.port_number}
                                  id={`crossing-${crossing.port_number}`}
                                  className="scroll-mt-24"
                                >
                                  <BorderCrossingCard
                                    crossing={crossing}
                                    language={language}
                                    index={idx}
                                    selectedDirection={direction}
                                    isFavorite={true}
                                    onToggleFavorite={onToggleFavorite}
                                    slug={portToSlug[crossing.port_number] || crossing.slug}
                                    crossingBase={crossingBase}
                                    snapshotAt={state.fetchedAt}
                                selectedLane={lane}
                                  />
                                </div>
                              ))}
                            </div>
                          </>
                        )}
                        {favCrossings.length > 0 && restCrossings.length > 0 && (
                          <div className="flex items-center gap-2 mb-2">
                            <span className="text-xs font-medium text-slate-700 dark:text-slate-200">
                              {language === 'en' ? 'All crossings' : 'Todos los cruces'}
                            </span>
                            <div className="flex-1 h-px bg-slate-200" />
                          </div>
                        )}
                        <div className="grid grid-cols-1 sm:grid-cols-2 2xl:grid-cols-3 gap-3 sm:gap-4">
                          {restBeforeAlert.map((crossing, idx) => (
                            <div
                              key={crossing.id || crossing.port_number}
                              id={`crossing-${crossing.port_number}`}
                              className="scroll-mt-24"
                            >
                              <BorderCrossingCard
                                crossing={crossing}
                                language={language}
                                index={idx}
                                selectedDirection={direction}
                                isFavorite={false}
                                onToggleFavorite={onToggleFavorite}
                                slug={portToSlug[crossing.port_number] || crossing.slug}
                                crossingBase={crossingBase}
                                snapshotAt={state.fetchedAt}
                                selectedLane={lane}
                              />
                            </div>
                          ))}
                        </div>
                        {restAfterAlert.length > 0 && (
                          <>
                            <div className="grid grid-cols-1 sm:grid-cols-2 2xl:grid-cols-3 gap-3 sm:gap-4">
                              {restAfterAlert.map((crossing, idx) => (
                                <div
                                  key={crossing.id || crossing.port_number}
                                  id={`crossing-${crossing.port_number}`}
                                  className="scroll-mt-24"
                                >
                                  <BorderCrossingCard
                                    crossing={crossing}
                                    language={language}
                                    index={idx + INTERSTITIAL_AFTER}
                                    selectedDirection={direction}
                                    isFavorite={false}
                                    onToggleFavorite={onToggleFavorite}
                                    slug={portToSlug[crossing.port_number] || crossing.slug}
                                    crossingBase={crossingBase}
                                    snapshotAt={state.fetchedAt}
                                selectedLane={lane}
                                  />
                                </div>
                              ))}
                            </div>
                          </>
                        )}
                      </>
                    );
                  })()}
                  {isNarrow && hiddenCardCount > 0 && (
                    <button
                      onClick={() => { setShowAllCards(true); track('show-all-crossings'); }}
                      className="mt-3 w-full rounded-lg border border-slate-200 dark:border-gray-700 py-3 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-gray-800"
                    >
                      {language === 'en'
                        ? `Show all ${visibleCrossings.length} crossings`
                        : `Ver los ${visibleCrossings.length} cruces`}
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Sidebar: USD/MXN + stats. xl: shown to the right; mobile: stacked below. */}
            <aside className="xl:col-span-3 space-y-3">
              <ExchangeRateWidget exchangeRate={state.exchangeRate} language={language} theme="light" compact />
              <p className="text-xs text-slate-600 dark:text-slate-300">{language === 'es' ? 'Resumen: ' : 'Summary: '}{laneLabel(lane, language)}</p>
              <Suspense fallback={<p role="status" className="text-xs text-slate-600 dark:text-slate-300">{language === 'es' ? 'Cargando resumen…' : 'Loading summary…'}</p>}>
              <StatsOverview
                crossings={filteredCrossings}
                lane={lane}
                selectedDirection={direction}
                language={language}
                theme="light"
                regionLabel={regionLabel}
                layout="sidebar"
              />
              </Suspense>
            </aside>
          </div>

          </>
    </>
  );
}
