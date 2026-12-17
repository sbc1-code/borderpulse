import React, { Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import { RefreshCw, BarChart3, Share2, Search, X, MapPin, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
// The share dialog and the detailed list are their own chunks: neither is
// needed to show the by-city list.
const ShareModal = React.lazy(() => import('@/components/dashboard/ShareModal'));
const DashboardListView = React.lazy(() => import('@/components/dashboard/DashboardListView'));
const SavedCrossingsBar = React.lazy(() => import('@/components/dashboard/SavedCrossingsBar'));
const CrossingMapExplorer = React.lazy(() => import('@/components/dashboard/CrossingMapExplorer'));
const AnalyticsView = React.lazy(() => import('@/components/dashboard/AnalyticsView'));
import AboutFooter from '@/components/dashboard/AboutFooter';
// A failed ad chunk must not keep visitors from seeing the wait report.
const DashboardAd = React.lazy(() => import('@/components/ads/DashboardAd').catch(() => ({ default: () => null })));
const BottomAdSlot = React.lazy(() => import('@/components/ads/BottomAdSlot').catch(() => ({ default: () => null })));
import InstallPrompt from '@/components/dashboard/InstallPrompt';
import SkeletonCard from '@/components/dashboard/SkeletonCard';
import StaleDataBanner from '@/components/dashboard/StaleDataBanner';
import PopularCrossings from '@/components/dashboard/PopularCrossings';
import LaneSelector from '@/components/dashboard/LaneSelector';
import CrossingDirectory from '@/components/dashboard/CrossingDirectory';
import MyCrossingHero from '@/components/dashboard/MyCrossingHero';
import { Link } from 'react-router-dom';
import { FRESHNESS, freshnessOf, fetchLabel } from '@/lib/trustState';
import { readSavedLane, syncMyCrossing, writeSavedLane } from '@/lib/myCrossing';
import { reportCityForSlug } from '@/lib/reportCities';
import { currentSearchParams } from '@/lib/queryState';
import { canonicalPortNumber } from '@/lib/portIdentity';
import { LOCAL_LANES, normalizeLane, laneLabel } from '@/lib/laneContext';
import { availableLaneWait } from '@/lib/crossingAvailability';
import { CORRIDORS, corridorFor } from '@/lib/corridors';
import { crossingSearchTerms } from '@/lib/crossingNames';
import { dataService } from '@/components/utils/dataService';
import { subscribeToBorderData } from '@/lib/liveDataSubscription';
import { recordSnapshot } from '@/components/utils/waitTimeHistory';
import { updatePageMeta } from '@/lib/seo';
import { buildSlugMap } from '@/lib/slugs';
import { track } from '@/lib/analytics';
import { findNearestCrossing } from '@/lib/geo';
import { usePersistentLanguage } from '@/lib/useLanguage';
import { ENGLISH_HOME, SPANISH_HOME } from '@/lib/homeMeta';
import { readFavorites, readStorage, writeStorage } from '@/lib/browserStorage';
import styles from './Dashboard.module.css';

const REGIONS = [
  { code: 'ALL', label: { en: 'All', es: 'Todos' } },
  { code: 'CA', label: { en: 'California', es: 'California' } },
  { code: 'AZ', label: { en: 'Arizona', es: 'Arizona' } },
  { code: 'NM', label: { en: 'New Mexico', es: 'Nuevo México' } },
  { code: 'TX', label: { en: 'Texas', es: 'Texas' } },
];

const regionLabelFor = (code, lang) => {
  const r = REGIONS.find((x) => x.code === code);
  return r ? (r.label[lang] || r.label.en) : '';
};

export default function Dashboard() {
  const [state, setState] = useState({
    crossings: [],
    exchangeRate: null,
    isLoading: true,
    isRefreshing: false,
    source: null,
    fetchedAt: null,
    success: false,
    fromFallback: false,
    unavailable: false,
  });

  const location = useLocation();
  const spanishHome = /^\/es\/?$/.test(location.pathname);
  const crossingBase = spanishHome ? '/cruce' : '/crossing';
  const storedLanguage = usePersistentLanguage();
  const language = spanishHome ? 'es' : storedLanguage;
  const [searchParams, setSearchParams] = useSearchParams();
  const lane = normalizeLane(searchParams.get('lane'));
  const areaParam = searchParams.get('area');
  const regionParam = searchParams.get('region');
  const searchParam = searchParams.get('q') || '';
  // Three views of the same feed. No `display` is the default: every crossing
  // by city. `display=map` is the border map and `display=list` the detailed
  // cards. A link that selects a map point or the recorded history (older
  // shared links have no `display`) still opens the map.
  const displayParam = searchParams.get('display');
  const presentation = displayParam === 'list' ? 'list'
    : displayParam === 'map' || searchParams.has('port') || searchParams.has('mode') ? 'map'
      : 'city';
  const selectedPort = canonicalPortNumber(searchParams.get('port'));
  const direction = 'northbound';
  // A bare home URL is the whole border. Explicit URL state, including Back,
  // takes precedence over old saved regional preferences.
  // Derive filters from the committed router location. Mirrored optimistic
  // state can survive a Back navigation that interrupts a router transition.
  const corridor = corridorFor(areaParam)?.id || '';
  const region = corridor || areaParam === 'all' ? 'ALL' : REGIONS.some(r => r.code === regionParam) ? regionParam : 'ALL';
  const search = searchParam;
  // Keep typing synchronous while the router renders the filtered results.
  const [searchInput, setSearchInput] = useState(search);
  useLayoutEffect(() => {
    // Ignore superseded router commits. Clear, shared links and Back/Forward
    // still restore the field from the active URL.
    if ((currentSearchParams().get('q') || '') === search) setSearchInput(search);
  }, [location.key, search]);
  const [showWithoutCurrentWaits, setShowWithoutCurrentWaits] = useState(true);
  const [view, setView] = useState('live');
  const [focusedPort, setFocusedPort] = useState(null);
  // The map chunk is requested the first time the map view is opened.
  const [mapUsed, setMapUsed] = useState(presentation === 'map');
  useEffect(() => { if (presentation === 'map') setMapUsed(true); }, [presentation]);
  const [shareOpen, setShareOpen] = useState(false);
  // The dialog chunk is requested the first time Share is pressed.
  const [shareUsed, setShareUsed] = useState(false);
  useEffect(() => { if (shareOpen) setShareUsed(true); }, [shareOpen]);
  const [showGeoPrompt, setShowGeoPrompt] = useState(false);
  const [geoLocating, setGeoLocating] = useState(false);
  const [nearby, setNearby] = useState(null);
  const [favorites, setFavorites] = useState(readFavorites);
  const [favoriteError, setFavoriteError] = useState(false);
  const [cityTerms, setCityTerms] = useState(null);
  const ensureCityTerms = useCallback(() => {
    if (!cityTerms) import('@/lib/sisterCitySearch').then((m) => setCityTerms(m.PORT_SEARCH_TERMS));
  }, [cityTerms]);
  useEffect(() => {
    if (search) ensureCityTerms();
  }, [search, ensureCityTerms]);

  // Map port_number → slug for /crossing/{slug} links and /data/aggregates/{slug}.json fetches.
  const portToSlug = useMemo(() => {
    if (!state.crossings.length) return {};
    return buildSlugMap(state.crossings).portToSlug;
  }, [state.crossings]);

  const handleToggleFavorite = useCallback((portNumber) => {
    const adding = !favorites.includes(portNumber);
    const next = adding ? [...favorites, portNumber] : favorites.filter(port => port !== portNumber);
    if (!writeStorage('borderPulse_favorites', JSON.stringify(next))) {
      setFavoriteError(true);
      return;
    }
    setFavorites(next);
    setFavoriteError(false);
    track('favorite-toggle', { action: adding ? 'add' : 'remove' });
    if (adding) track('my-crossing-save', { slug: portToSlug[portNumber] || 'unknown', rank: next.length === 1 ? 'first' : 'also', source: 'home' });
  }, [favorites, portToSlug]);

  const favoritesSet = useMemo(() => new Set(favorites), [favorites]);

  const load = async () => {
    setState((s) => ({ ...s, isRefreshing: true }));
    await dataService.getBorderData();
  };

  useEffect(() => {
    const applyData = (data) => {
      setState({
        crossings: data.crossings || [],
        exchangeRate: data.exchange_rate,
        isLoading: false,
        isRefreshing: false,
        source: data.source,
        fetchedAt: data.timestamp,
        success: data.success,
        fromFallback: Boolean(data.fromFallback),
        unavailable: Boolean(data.unavailable),
      });
      if (data.success) {
        recordSnapshot(data.crossings, 'northbound', data.timestamp);
      }
    };
    return subscribeToBorderData(applyData);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Geolocation prompt for first-visit users (#7).
  // Skip if the user has explicitly denied, already chose a default region,
  // or already saved a region preference. Geolocation is only requested on
  // explicit click (one-tap consent), not silently.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try { localStorage.removeItem('borderPulse_geoCoords'); } catch { /* blocked storage */ }
    const denied = readStorage('borderPulse_geoConsent') === 'denied';
    const defaultRegion = readStorage('borderPulse_defaultRegion');
    const savedRegion = readStorage('borderPulse_region');
    if (denied || defaultRegion || savedRegion) return;
    if (!('geolocation' in navigator)) return;
    setShowGeoPrompt(true);
  }, []);

  const dismissGeoPrompt = useCallback(() => {
    writeStorage('borderPulse_geoConsent', 'denied');
    setShowGeoPrompt(false);
  }, []);

  const acceptGeoPrompt = useCallback(() => {
    if (!('geolocation' in navigator)) {
      setShowGeoPrompt(false);
      return;
    }
    setGeoLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        // Only the open dashboard uses this coarse fix for nearby results.
        setNearby({ lat: Math.round(latitude * 100) / 100, lng: Math.round(longitude * 100) / 100 });
        const nearest = findNearestCrossing(state.crossings, latitude, longitude);
        if (nearest && nearest.state) {
          writeStorage('borderPulse_defaultRegion', nearest.state);
          writeStorage('borderPulse_region', nearest.state);
          // The local crossing area when there is one (San Diego-Tijuana, El
          // Paso-Juárez...), otherwise the state.
          const local = CORRIDORS.find((c) => c.ports.includes(String(nearest.port_number)));
          setSearchParams(() => {
            const next = currentSearchParams();
            next.delete('port');
            if (local) {
              next.set('area', local.id);
              next.delete('region');
            } else {
              next.delete('area');
              next.set('region', nearest.state);
            }
            return next;
          });
        }
        setGeoLocating(false);
        setShowGeoPrompt(false);
      },
      () => {
        // Treat geolocation errors / user cancellation as a denial so we don't re-prompt.
        writeStorage('borderPulse_geoConsent', 'denied');
        setGeoLocating(false);
        setShowGeoPrompt(false);
      },
      { timeout: 10000, maximumAge: 600000 },
    );
  }, [state.crossings, setSearchParams]);

  useEffect(() => {
    const title = language === 'en'
      ? ENGLISH_HOME.title
      : SPANISH_HOME.title;
    const description = spanishHome
      ? SPANISH_HOME.description
      : language === 'en'
        ? ENGLISH_HOME.description
        : SPANISH_HOME.description;
    const canonical = spanishHome ? 'https://borderpulse.com/es/' : 'https://borderpulse.com/';
    updatePageMeta({
      title,
      description,
      ogTitle: title,
      ogDescription: description,
      ogUrl: canonical,
      canonical,
      lang: spanishHome ? 'es' : language,
    });
  }, [language, spanishHome]);

  const changeRegion = (r) => {
    try {
      localStorage.setItem('borderPulse_region', r);
      localStorage.removeItem('borderPulse_corridor');
    } catch { /* Filters still work when browser storage is unavailable. */ }
    track('region-filter', { region: r });
    const next = currentSearchParams();
    next.delete('area');
    next.delete('port');
    next.set('region', r);
    setSearchParams(next);
  };

  const changeCorridor = (id) => {
    setShowGeoPrompt(false);
    setFocusedPort(null);
    try {
      localStorage.setItem('borderPulse_corridor', id);
      localStorage.setItem('borderPulse_region', 'ALL');
    } catch { /* A blocked write must not prevent local comparison. */ }
    track('corridor-filter', { corridor: id || 'all' });
    const next = currentSearchParams();
    next.set('area', id || 'all');
    next.delete('region');
    next.delete('q');
    next.delete('port');
    setSearchParams(next);
  };

  const changeLane = (value) => {
    const next = currentSearchParams();
    next.set('lane', normalizeLane(value));
    // Remembered for the My crossing card and shortcut; plain URLs stay standard.
    writeSavedLane(normalizeLane(value));
    if (corridor) next.set('area', corridor);
    setSearchParams(next);
  };

  const changeSearch = (value) => {
    setSearchInput(value);
    const next = currentSearchParams();
    value ? next.set('q', value) : next.delete('q');
    next.delete('port');
    setSearchParams(next, { replace: true });
  };
  const selectPort = (id) => {
    const next = currentSearchParams();
    next.set('port', id);
    if (next.toString() !== currentSearchParams().toString()) setSearchParams(next);
  };
  const closePort = useCallback(() => {
    const next = currentSearchParams();
    next.delete('port');
    setSearchParams(next, { replace: true });
  }, [searchParams, setSearchParams]);
  const showWholeBorder = () => {
    changeCorridor('');
    setShowWithoutCurrentWaits(true);
  };
  const changePresentation = (display) => {
    const next = currentSearchParams();
    if (display === 'list' || display === 'map') next.set('display', display);
    else next.delete('display');
    if (display !== 'map') { next.delete('mode'); next.delete('at'); next.delete('port'); }
    setSearchParams(next);
  };
  // An older link that opened the map through `port` or `mode` alone keeps
  // the map once that selection is cleared.
  useEffect(() => {
    if (presentation !== 'map' || displayParam === 'map') return;
    const next = currentSearchParams();
    next.set('display', 'map');
    setSearchParams(next, { replace: true });
  }, [presentation, displayParam, setSearchParams]);

  // Keep the site shell's My crossing shortcut in step with the saved list.
  useEffect(() => {
    if (!state.crossings.length) return;
    syncMyCrossing(favorites, state.crossings, portToSlug, (slug) => reportCityForSlug(slug)?.id || null);
  }, [favorites, portToSlug, state.crossings]);

  // Saved crossings that still exist in the feed, first one first.
  const savedCrossings = useMemo(() => favorites
    .map((port) => state.crossings.find((c) => c.port_number === port))
    .filter((c) => c && portToSlug[c.port_number])
    .map((c) => ({ crossing: c, slug: portToSlug[c.port_number] })),
  [favorites, portToSlug, state.crossings]);
  // The saved crossing opens in the lane last chosen, unless this URL names one.
  const heroLane = searchParams.has('lane') ? lane : (readSavedLane() || lane);

  // The header's search button lands here with #find.
  useEffect(() => {
    if (state.isLoading || location.hash !== '#find') return;
    document.getElementById('crossing-search')?.focus();
  }, [state.isLoading, location.hash, location.key]);

  // Filter by region + search; then sort heaviest first, keep null waits last.
  const filteredCrossings = useMemo(() => {
    const q = search.trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    return state.crossings.filter((c) => {
      if (corridor && !corridorFor(corridor)?.ports.includes(String(c.port_number))) return false;
      if (region !== 'ALL' && c.state !== region) return false;
      if (!q) return true;
      return crossingSearchTerms(c, cityTerms).includes(q);
    });
  }, [state.crossings, region, search, corridor, cityTerms]);

  const sortedCrossings = useMemo(() => {
    return [...filteredCrossings].sort((a, b) => {
      const aFav = favoritesSet.has(a.port_number) ? 1 : 0;
      const bFav = favoritesSet.has(b.port_number) ? 1 : 0;
      if (aFav !== bFav) return bFav - aFav;
      const waitA = availableLaneWait(a, lane);
      const waitB = availableLaneWait(b, lane);
      if (waitA == null && waitB == null) return 0;
      if (waitA == null) return 1;
      if (waitB == null) return -1;
      return waitB - waitA;
    });
  }, [filteredCrossings, lane, favoritesSet]);

  if (state.isLoading) {
    return (
      <div className="mx-auto w-full max-w-[1600px] overflow-x-hidden p-3 sm:p-4 lg:p-6 space-y-3">
        <div className="flex items-center gap-2 mb-4">
          <RefreshCw className="w-4 h-4 animate-spin text-slate-400" />
          <p className="text-sm text-slate-500">
            {language === 'en' ? 'Loading border data…' : 'Cargando datos fronterizos…'}
          </p>
        </div>
        {Array.from({ length: 6 }).map((_, i) => (
          <SkeletonCard key={i} />
        ))}
      </div>
    );
  }

  const freshness = freshnessOf(state.fetchedAt);
  const es = language === 'es';
  const sourceUrl = state.source?.url || 'https://bwt.cbp.gov/';
  const hero = presentation === 'city' && !search && savedCrossings.length > 0 ? savedCrossings[0] : null;
  const adSlot = <Suspense fallback={null}><DashboardAd label={language === 'en' ? 'Advertisement' : 'Publicidad'} language={language} /></Suspense>;
  const viewButtons = [
    { id: 'city', en: 'By city', es: 'Por ciudad' },
    { id: 'list', en: 'List', es: 'Lista' },
    { id: 'map', en: 'Map', es: 'Mapa' },
  ];

  return (
    <div className={`${styles.dashboard} mx-auto w-full ${presentation === 'city' ? 'max-w-[1100px]' : 'max-w-[1600px]'} px-3 pb-6 pt-3 sm:px-4 lg:px-6`}>
      <header className="mb-3">
        <h1 className="text-[22px] font-extrabold leading-7 tracking-tight text-slate-900 sm:text-3xl sm:leading-9 dark:text-white">
          {language === 'en' ? 'US–Mexico border wait times' : 'Tiempos de espera en la frontera México–EE. UU.'}
        </h1>
        <div className="mt-0.5 flex items-center justify-between gap-2">
          <p className="min-w-0 text-[13px] leading-5 text-slate-600 dark:text-slate-300">
            <span className={freshness.state === FRESHNESS.STALE ? 'font-medium text-amber-700 dark:text-amber-400' : undefined}>
              {fetchLabel(freshness.state, freshness.age, language)}
            </span>
            <span aria-hidden="true"> · </span>
            <a href={sourceUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
              {es ? 'Fuente: CBP' : 'Source: CBP'}
            </a>
          </p>
          <div className="flex shrink-0 items-center gap-1">
            <Button
              variant={view === 'analytics' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setView((v) => (v === 'analytics' ? 'live' : 'analytics'))}
              className="gap-1 min-h-11 min-w-11"
              aria-label={view === 'analytics' ? (language === 'en' ? 'Reports' : 'Reportes') : (language === 'en' ? 'Analytics' : 'Análisis')}
              aria-pressed={view === 'analytics'}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span className="text-xs hidden sm:inline">
                {view === 'analytics'
                  ? (language === 'en' ? 'Reports' : 'Reportes')
                  : (language === 'en' ? 'Analytics' : 'Análisis')}
              </span>
            </Button>
            <Button variant="outline" size="sm" onClick={() => setShareOpen(true)} className="gap-1 min-h-11 min-w-11" aria-label={language === 'en' ? 'Share' : 'Compartir'}>
              <Share2 className="w-3.5 h-3.5" />
              <span className="text-xs hidden sm:inline">
                {language === 'en' ? 'Share' : 'Compartir'}
              </span>
            </Button>
            <Button variant="outline" size="sm" onClick={load} disabled={state.isRefreshing} className="gap-1 min-h-11 min-w-11" aria-label={language === 'en' ? 'Refresh' : 'Actualizar'}>
              <RefreshCw className={`w-3.5 h-3.5 ${state.isRefreshing ? 'animate-spin' : ''}`} />
              <span className="text-xs hidden sm:inline">
                {language === 'en' ? 'Refresh' : 'Actualizar'}
              </span>
            </Button>
          </div>
        </div>
      </header>

      {/* Offline / stale data warning */}
      <StaleDataBanner fetchedAt={state.fetchedAt} language={language} />

      {favoriteError && <p role="status" className="mb-3 text-sm text-amber-800 dark:text-amber-300">
        {language === 'en'
          ? 'Your browser could not save this change. Allow site storage and try again.'
          : 'Tu navegador no pudo guardar este cambio. Permite el almacenamiento del sitio e inténtalo de nuevo.'}
      </p>}

      {view === 'analytics' && <p className="mb-3 text-sm text-slate-600 dark:text-slate-300">{language === 'es' ? 'Historial: auto estándar' : 'History: standard passenger lane'}</p>}
      {view === 'analytics' ? (
        <Suspense
          fallback={
            <div className="flex items-center justify-center h-[40vh]">
              <div className="text-center">
                <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-slate-400" />
                <p className="text-xs text-slate-500">
                  {language === 'en' ? 'Loading analytics...' : 'Cargando analisis...'}
                </p>
              </div>
            </div>
          }
        >
          <AnalyticsView crossings={filteredCrossings} language={language} direction={direction} />
        </Suspense>
      ) : (
        <>
          {/* Someone with a saved crossing gets their answer before anything else. */}
          {hero && (
            <div className="mb-4">
              <MyCrossingHero
                crossing={hero.crossing}
                slug={hero.slug}
                others={savedCrossings.slice(1)}
                lane={heroLane}
                language={language}
                crossingBase={crossingBase}
                snapshotAt={state.fetchedAt}
                sourceUrl={sourceUrl}
                onLaneChange={changeLane}
                onToggleSaved={handleToggleFavorite}
              />
              <InstallPrompt language={language} />
              {adSlot}
            </div>
          )}

          <div className={presentation === 'city' ? 'mb-3' : styles.filters}>
          {presentation === 'city' && (
            <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-3">
              <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
                {es ? `Los ${state.crossings.length} cruces` : `All ${state.crossings.length} crossings`}
              </h2>
              {!hero && (
                <p id="my-crossing" className="scroll-mt-20 text-xs text-slate-600 dark:text-slate-300">
                  {es ? 'Toca la estrella para guardar tu cruce.' : 'Tap a star to save your crossing.'}
                </p>
              )}
            </div>
          )}
          {/* Geolocation prompt — first-visit only (#7). One-tap consent. */}
          {showGeoPrompt && presentation === 'list' && (
            <details className={styles.geoPrompt}>
              <summary className="flex min-h-11 cursor-pointer items-center gap-2 text-xs sm:text-sm text-slate-700 dark:text-slate-300 min-w-0">
                <MapPin className="w-4 h-4 text-blue-600 shrink-0" />
                <span className="truncate">
                  {language === 'en'
                    ? '📍 Show crossings near you?'
                    : '📍 ¿Mostrar cruces cerca de ti?'}
                </span>
              </summary>
              <div className="flex items-center gap-1.5 shrink-0">
                <Button
                  size="sm"
                  variant="default"
                  className="min-h-11 px-3 text-sm"
                  onClick={acceptGeoPrompt}
                  disabled={geoLocating}
                >
                  {geoLocating
                    ? (language === 'en' ? 'Locating…' : 'Ubicando…')
                    : (language === 'en' ? 'Yes' : 'Sí')}
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  className="min-h-11 px-3 text-sm text-slate-900 hover:bg-blue-100 dark:text-slate-900 dark:hover:bg-blue-100"
                  onClick={dismissGeoPrompt}
                >
                  {language === 'en' ? 'Not now' : 'Ahora no'}
                </Button>
              </div>
            </details>
          )}

          {/* Search + region filter */}
          <div className={styles.searchRow}>
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
              <input
                type="search"
                inputMode="search"
                placeholder={language === 'en' ? 'Search crossing or city (Tijuana, Juárez…)' : 'Buscar garita o ciudad (Tijuana, Juárez…)'}
                value={searchInput}
                onFocus={ensureCityTerms}
                onChange={(e) => { ensureCityTerms(); changeSearch(e.target.value); }}
                id="crossing-search"
                aria-label={language === 'en' ? 'Search crossings by name or city' : 'Buscar cruces por nombre o ciudad'}
                className="w-full h-11 pl-9 pr-12 rounded-lg border border-slate-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-blue-500/30"
              />
              {searchInput && (
                <button
                  onClick={() => changeSearch('')}
                  aria-label={language === 'en' ? 'Clear search' : 'Borrar búsqueda'}
                  className="absolute right-0 top-0 h-11 w-11 flex items-center justify-center rounded-md hover:bg-slate-100 dark:hover:bg-gray-800"
                >
                  <X className="w-3.5 h-3.5 text-slate-400" />
                </button>
              )}
            </div>
            <div className={styles.regions} role="group" aria-label={language === 'en' ? 'Filter by region' : 'Filtrar por región'} tabIndex={0}>
              {presentation === 'city' && showGeoPrompt && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={acceptGeoPrompt}
                  disabled={geoLocating}
                  className="h-11 shrink-0 gap-1 px-3 text-xs"
                  aria-pressed="false"
                >
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                  {geoLocating ? (language === 'en' ? 'Locating…' : 'Ubicando…') : (language === 'en' ? 'Near me' : 'Cerca de mí')}
                </Button>
              )}
              {REGIONS.map((r) => (
                <Button
                  key={r.code}
                  variant={region === r.code ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => changeRegion(r.code)}
                  className="h-11 shrink-0 px-3 text-xs"
                  aria-pressed={region === r.code}
                >
                  {r.label[language] || r.label.en}
                </Button>
              ))}
            </div>
          </div>


          {presentation === 'city' ? (
            <div className="mt-2 space-y-1">
              <div className={styles.regions} role="group" aria-label={es ? 'Cambiar carril' : 'Switch lane'}>
                {LOCAL_LANES.map((item) => {
                  const active = lane === item.key;
                  return (
                    <Button
                      key={item.key}
                      variant={active ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => changeLane(item.key)}
                      className="h-11 shrink-0 px-3 text-xs"
                      aria-pressed={active}
                    >
                      {es ? item.es : item.en}
                    </Button>
                  );
                })}
              </div>
              <details className="text-sm">
                <summary className="flex min-h-11 cursor-pointer list-none items-center gap-1 text-[13px] text-slate-700 dark:text-slate-200 [&::-webkit-details-marker]:hidden">
                  <span>
                    {es ? 'Mostrando: ' : 'Showing: '}
                    <strong>{laneLabel(lane, language)}</strong>
                    {' · '}
                    {corridorFor(corridor)?.name || (region !== 'ALL' ? regionLabelFor(region, language) : (es ? 'toda la frontera' : 'the whole border'))}
                  </span>
                  <span className="ml-1 font-semibold text-emerald-800 underline underline-offset-2 dark:text-emerald-300">{es ? 'Cambiar' : 'Change'}</span>
                </summary>
                <div className={`${styles.areaRow} mb-2`}>
                  <div className={styles.area}>
                    <label htmlFor="local-corridor" className="text-sm font-medium text-slate-700 dark:text-slate-300">{language === 'es' ? 'Tu zona de cruce' : 'Your crossing area'}</label>
                    <select id="local-corridor" value={corridor} onChange={e => changeCorridor(e.target.value)} className="min-h-11 min-w-0 max-w-full flex-1 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 dark:border-gray-600 dark:bg-gray-900 dark:text-white">
                      <option value="">{language === 'es' ? 'Todos los cruces' : 'All crossings'}</option>
                      {CORRIDORS.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  </div>
                  <LaneSelector lane={lane} onChange={changeLane} language={language} />
                </div>
              </details>
            </div>
          ) : (
          <div className={styles.areaRow}>
          <div className={styles.area}>
            <label htmlFor="local-corridor" className="text-sm font-medium text-slate-700 dark:text-slate-300">{language === 'es' ? 'Tu zona de cruce' : 'Your crossing area'}</label>
            <select id="local-corridor" value={corridor} onChange={e => changeCorridor(e.target.value)} className="min-h-11 min-w-0 max-w-full flex-1 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 dark:border-gray-600 dark:bg-gray-900 dark:text-white">
              <option value="">{language === 'es' ? 'Todos los cruces' : 'All crossings'}</option>
              {CORRIDORS.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          {(presentation === 'map' || !corridor) && <LaneSelector lane={lane} onChange={changeLane} language={language} />}
          </div>
          )}
          </div>

          {presentation === 'city' && (
            <>
              {filteredCrossings.length === 0 ? (
                <Card id="crossing-results" className="border-dashed">
                  <CardContent className="p-8 text-center text-sm text-slate-500">
                    {state.unavailable && state.crossings.length === 0
                      ? (language === 'en'
                        ? 'Reports could not load. No waits are shown.'
                        : 'No cargaron los reportes. No se muestran esperas.')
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
                <CrossingDirectory
                  crossings={filteredCrossings}
                  portToSlug={portToSlug}
                  lane={lane}
                  language={language}
                  crossingBase={crossingBase}
                  favoritesSet={favoritesSet}
                  onToggleSaved={handleToggleFavorite}
                  afterFirstState={hero ? null : adSlot}
                />
              )}
              <div className="mb-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                <p className="text-xs leading-5 text-slate-600 dark:text-slate-300">
                  {es
                    ? `${laneLabel(lane, 'es')}, de oeste a este. Son esperas reportadas por CBP, no el tiempo total del viaje.`
                    : `${laneLabel(lane, 'en')}, west to east. CBP-reported waits, not total trip time.`}
                </p>
                <div role="group" aria-label={es ? 'Vista de cruces' : 'Crossing view'} className="flex gap-1">
                  {viewButtons.map((item) => (
                    <Button key={item.id} variant={presentation === item.id ? 'default' : 'outline'} className="min-h-11" size="sm" aria-pressed={presentation === item.id} onClick={() => changePresentation(item.id)}>{es ? item.es : item.en}</Button>
                  ))}
                </div>
              </div>

              <section className="mb-4 mt-5" aria-labelledby="plan-your-crossing">
                <h2 id="plan-your-crossing" className="mb-2 text-lg font-bold tracking-tight text-slate-900 dark:text-white">
                  {es ? 'Planea tu cruce' : 'Plan your crossing'}
                </h2>
                <div className="grid gap-x-6 rounded-2xl border border-slate-200 bg-white px-4 py-1 sm:grid-cols-2 dark:border-slate-700 dark:bg-slate-900">
                  {[
                    { to: '/best-time/', title: es ? 'Mejor hora para cruzar' : 'Best time to cross', sub: es ? 'Hora por hora, últimos 30 días' : 'Hour by hour, last 30 days' },
                    { to: `/blog/${es ? 'viaje-medico-a-juarez-desde-el-paso' : 'medical-trip-to-juarez-from-el-paso'}/`, guide: true, title: es ? 'Dentista, farmacia o médico en Ciudad Juárez' : 'Dentist, pharmacy or doctor in Ciudad Juárez', sub: es ? 'Guía de cruce desde El Paso' : 'Crossing guide from El Paso' },
                    { to: `/blog/${es ? 'viaje-medico-a-tijuana-desde-san-diego' : 'medical-trip-to-tijuana-from-san-diego'}/`, guide: true, title: es ? 'Dentista, farmacia o médico en Tijuana' : 'Dentist, pharmacy or doctor in Tijuana', sub: es ? 'Guía de cruce desde San Diego' : 'Crossing guide from San Diego' },
                    { to: `/blog/${es ? 'traer-medicamentos-con-receta-de-mexico' : 'bringing-prescription-medication-back-from-mexico'}/`, guide: true, title: es ? 'Traer medicamentos de regreso' : 'Bringing medication back', sub: es ? 'Lo que permite CBP, con fuentes' : 'What CBP allows, with sources' },
                    { to: '/blog/', title: es ? 'Todas las guías' : 'All guides', sub: es ? 'Paseos de un día, reglas y programas' : 'Day trips, rules and programs' },
                    { to: es ? '/es/widget/' : '/widget/', title: es ? 'Widget gratis' : 'Free widget', sub: es ? 'Pon estas esperas en tu propio sitio' : 'Put these waits on your own site' },
                  ].map((item) => (
                    <Link
                      key={item.to}
                      to={item.to}
                      onClick={item.guide ? () => track('guide-open', { slug: item.to.split('/')[2], source: 'home-plan' }) : undefined}
                      className="flex min-h-14 items-center justify-between gap-3 border-b border-slate-100 py-2 last:border-b-0 dark:border-slate-800"
                    >
                      <span className="min-w-0">
                        <span className="block text-[15px] font-semibold text-slate-900 dark:text-white">{item.title}</span>
                        <span className="block text-xs text-slate-600 dark:text-slate-300">{item.sub}</span>
                      </span>
                      <ChevronRight aria-hidden="true" className="h-4 w-4 shrink-0 text-slate-400" />
                    </Link>
                  ))}
                </div>
              </section>
            </>
          )}

          {/* The list and map placeholders are a screen tall, so the sections under them stay below
              the fold until the view arrives instead of showing first and being pushed down (0.29 layout shift). */}
          {presentation === 'list' && (
            <Suspense fallback={<p role="status" className="min-h-screen py-8 text-sm text-slate-500">{language === 'es' ? 'Cargando lista…' : 'Loading list…'}</p>}>
              <DashboardListView
                nearby={nearby}
                state={state}
                lane={lane}
                language={language}
                direction={direction}
                corridor={corridor}
                region={region}
                search={search}
                crossingBase={crossingBase}
                portToSlug={portToSlug}
                filteredCrossings={filteredCrossings}
                sortedCrossings={sortedCrossings}
                favoritesSet={favoritesSet}
                onToggleFavorite={handleToggleFavorite}
                onLaneChange={changeLane}
                selectedPort={selectedPort}
                viewButtons={viewButtons}
                onPresentationChange={changePresentation}
                regionLabel={corridorFor(corridor)?.name || regionLabelFor(region, language)}
                regionName={region !== 'ALL' ? regionLabelFor(region, language) : ''}
                showWithoutCurrentWaits={showWithoutCurrentWaits}
                onShowWithoutCurrentWaits={setShowWithoutCurrentWaits}
                focusedPort={focusedPort}
                onFocusPort={setFocusedPort}
              />
            </Suspense>
          )}
          {presentation === 'map' && favorites.length > 0 && (
            <Suspense fallback={null}>
              <SavedCrossingsBar
                favorites={favorites}
                crossings={state.crossings}
                portToSlug={portToSlug}
                lane={lane}
                crossingBase={crossingBase}
                language={language}
              />
            </Suspense>
          )}
          {/* The map is its own chunk: load it the first time it is asked for,
              then keep it mounted so its selection survives a view change. */}
          {mapUsed && <div hidden={presentation !== 'map'}>
            <Suspense fallback={<p role="status" className="min-h-screen py-8 text-sm text-slate-500">{language === 'es' ? 'Cargando mapa fronterizo…' : 'Loading border map…'}</p>}>
              <CrossingMapExplorer crossings={sortedCrossings} allCount={state.crossings.length} language={language} lane={lane} fetchedAt={state.fetchedAt} success={state.success} fromFallback={state.fromFallback} unavailable={state.unavailable} selectedPort={selectedPort} onSelect={selectPort} onClose={closePort} onAll={showWholeBorder} onLaneChange={changeLane} portToSlug={portToSlug} crossingBase={crossingBase} favoritesSet={favoritesSet} onToggleFavorite={handleToggleFavorite} scopeKey={region === 'ALL' && !corridor && !search ? 'ALL' : `${region}|${corridor}|${search}`} active={presentation === 'map'} onDisplayChange={changePresentation} />
            </Suspense>
          </div>}
          <PopularCrossings lane={lane} crossings={state.crossings} language={language} crossingBase={crossingBase} />

          {!hero && <InstallPrompt language={language} ready={favorites.length > 0} />}
          {presentation !== 'city' && adSlot}
          {/* By-city view carries its ad after the answer; the second position is the end of the page. */}
          {presentation === 'city' && <Suspense fallback={null}><BottomAdSlot language={language} /></Suspense>}

          <AboutFooter
            language={language}
            fetchedAt={state.fetchedAt}
            count={state.crossings.length}
            direction={direction}
          />
        </>
      )}

      {shareUsed && (
        <Suspense fallback={null}>
          <ShareModal
            lane={lane}
            open={shareOpen}
            onOpenChange={setShareOpen}
            crossings={sortedCrossings}
            language={language}
            direction={direction}
            portToSlug={portToSlug}
            corridorId={corridor}
            fetchedAt={state.fetchedAt}
          />
        </Suspense>
      )}
    </div>
  );
}
