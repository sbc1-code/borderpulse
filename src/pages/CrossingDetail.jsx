import React, { Suspense, useEffect, useMemo, useState } from 'react';
import { useParams, useLocation, useSearchParams, useNavigate, Link, Navigate } from 'react-router-dom';
import { ArrowLeft, Clock, MapPin, RefreshCw, ArrowRight, Code, Car, User, Truck, ExternalLink } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import LaneSelector from '@/components/dashboard/LaneSelector';
import { normalizeLane, withLane } from '@/lib/laneContext';
import BorderCrossingCard from '@/components/dashboard/BorderCrossingCard';
import LaneRow from '@/components/dashboard/LaneRow';
import EmbedSnippetModal from '@/components/dashboard/EmbedSnippetModal';
import CrossingShare from '@/components/dashboard/CrossingShare';
const CrossingPhotoCard = React.lazy(() => import('@/components/dashboard/CrossingPhotoCard'));
import CrossingCameras from '@/components/dashboard/CrossingCameras';
import { cameraSourceFor } from '@/lib/cameras';
import { crossingDisplayName } from '@/lib/crossingNames';
import { crossingSearchDescription, crossingSearchHeading, crossingSearchTitle } from '@/lib/crossingSeo';
import SantaTeresaActions from '@/components/dashboard/SantaTeresaActions';
import SanYsidroDecision from '@/components/dashboard/SanYsidroDecision';
import { subscribeToBorderData } from '@/lib/liveDataSubscription';
import { buildSlugMap } from '@/lib/slugs';
import { getHoursSummary, nowInPortTz } from '@/components/utils/crossingMeta';
import { getWaitMinutes } from '@/components/utils/crossingDirection';
import { updatePageMeta, resetPageMeta } from '@/lib/seo';
import { nearestCrossings, kmToMiles, getCrossingCoords } from '@/lib/geo';
import { mapAppLinks } from '@/lib/mapLinks';
import { comparePairsFor } from '@/lib/comparePairs';
import { usePersistentLanguage } from '@/lib/useLanguage';
import { readFavorites } from '@/lib/browserStorage';
import HistoricalPattern from '@/components/dashboard/HistoricalPattern';
import WaitForecast from '@/components/dashboard/WaitForecast';
import WaitAlert from '@/components/dashboard/WaitAlert';
import { recentTimelineEntries, RECENT_TIMELINE_DAYS } from '@/lib/timelineFreshness';
import { isSparseCell } from '@/lib/aggregates';
import { hasPedestrianLane } from '@/lib/crossingAvailability';
import { pickLightestHour } from '@/lib/recommendations';
import { track } from '@/lib/analytics';
import AdsterraBanner from '@/components/ads/AdsterraBanner';
import SponsoredCard from '@/components/sponsors/SponsoredCard';
import { sponsorForPort, cityForPort, tripGuideCityForPort } from '@/lib/sponsors';
import TripGuideLinks from '@/components/TripGuideLinks';
import { reportCityForSlug } from '@/lib/cityReports';

const DAY_LABELS = {
  en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  es: ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'],
};

// Selector pill order Mon–Sun for ergonomics, but indices stay 0=Sun..6=Sat
// to match Date.getDay() and the aggregate `day` field.
const DAY_PILL_ORDER = [1, 2, 3, 4, 5, 6, 0];

function formatHour12(h, lang) {
  const suffix = h >= 12 ? (lang === 'en' ? 'PM' : 'p. m.') : (lang === 'en' ? 'AM' : 'a. m.');
  const h12 = h % 12 || 12;
  return `${h12} ${suffix}`;
}

// Compact AM/PM label for tight chart cells: "12a", "1a", "12p", "1p", etc.
// Same convention in EN and ES so the chart reads at a glance regardless
// of language.
function formatHourCompact(h) {
  const h12 = h % 12 || 12;
  return `${h12}${h < 12 ? 'a' : 'p'}`;
}

// Three-tier semantic color for the heatmap. Matches the per-hour bar
// scheme used in BestTime.jsx so the visual language is consistent across
// the per-crossing detail and the /best-time hub. Lay readers should be
// able to skim and see green = good without reading the legend.
function tierFor(val) {
  if (val == null) return 'sparse';
  if (val < 30) return 'good';
  if (val < 60) return 'typical';
  return 'heavy';
}

const TIER_BG = {
  sparse: 'rgb(241 245 249)',  // slate-100
  good: 'rgb(16 185 129)',     // emerald-500
  typical: 'rgb(245 158 11)',  // amber-500
  heavy: 'rgb(190 18 60)',     // rose-700: white chart labels remain legible
};

function formatDistance(km, lang) {
  if (km == null || !Number.isFinite(km)) return '';
  if (lang === 'es') {
    if (km < 10) return `${km.toFixed(1)} km`;
    return `${Math.round(km)} km`;
  }
  const mi = kmToMiles(km);
  if (mi == null) return '';
  if (mi < 10) return `${mi.toFixed(1)} mi`;
  return `${Math.round(mi)} mi`;
}

function faqItems(crossing, aggregate, lang) {
  const name = crossing.name;
  const hours = crossing.hours || (lang === 'en' ? 'check official CBP hours' : 'consultar horario oficial de CBP');
  const out = [];

  out.push({
    q: lang === 'en' ? `What are the current wait times at ${name}?` : `¿Cuáles son los tiempos de espera actuales en ${name}?`,
    a: lang === 'en'
      ? `Border Pulse pulls the latest wait time for ${name} from U.S. Customs and Border Protection on a regular schedule. Check the lane report clock and retrieval age shown above.`
      : `Border Pulse toma el tiempo de espera más reciente de ${name} de U.S. Customs and Border Protection con regularidad. Consulta la tarjeta arriba para ver el número en vivo.`,
  });

  out.push({
    q: lang === 'en' ? `What hours is ${name} open?` : `¿En qué horario abre ${name}?`,
    a: lang === 'en'
      ? `Official hours posted by CBP: ${hours}. Hours can change on U.S. federal holidays.`
      : `Horario oficial publicado por CBP: ${hours}. El horario puede cambiar en días festivos federales de EE.UU.`,
  });

  if (aggregate && aggregate.by_hour && aggregate.by_hour.length) {
    // Buckets are port-local; "today" must be the port's day, not the browser's.
    const today = nowInPortTz(crossing).day;
    const best = pickLightestHour(crossing, aggregate.by_hour, today);
    if (best) {
      out.push({
        q: lang === 'en' ? `What does the historical wait pattern show at ${name}?` : `¿Qué muestra el patrón histórico de espera en ${name}?`,
        a: lang === 'en'
          ? `In the last 30 days of standard-passenger CBP data, the hour with the lowest median for the full local weekday (${DAY_LABELS.en[today]}) at ${name} is ${formatHour12(best.hour, 'en')} (median ${best.median} min). This hour may have passed; it is not a forecast.`
          : `En los últimos 30 días de datos CBP de auto estándar, la hora con menor mediana del día local completo (${DAY_LABELS.es[today]}) en ${name} es ${formatHour12(best.hour, 'es')} (mediana ${best.median} min). Esa hora puede haber pasado; no es un pronóstico.`,
      });
    }
  }

  const laneList = [];
  const l = crossing.lanes || {};
  // Closed and N/A used to be missing objects. Keeping the status must not
  // add those lanes to this list.
  const listed = (lane) => {
    if (!lane || typeof lane !== 'object') return false;
    const status = String(lane.status || '').trim().toLowerCase();
    return status !== 'lanes closed' && status !== 'n/a';
  };
  if (listed(l.passenger_sentri)) laneList.push('SENTRI');
  if (listed(l.passenger_ready)) laneList.push('Ready Lane');
  if (listed(l.pedestrian_standard) || listed(l.pedestrian_ready)) laneList.push(lang === 'en' ? 'pedestrian' : 'peatonal');
  if (listed(l.commercial_standard) || listed(l.commercial_fast)) laneList.push(lang === 'en' ? 'commercial' : 'comercial');
  if (laneList.length) {
    out.push({
      q: lang === 'en' ? `What lanes are available at ${name}?` : `¿Qué carriles están disponibles en ${name}?`,
      a: lang === 'en'
        ? `${name} reports data for standard passenger plus: ${laneList.join(', ')}.`
        : `${name} reporta datos para pasajero estándar más: ${laneList.join(', ')}.`,
    });
  }

  return out;
}

// Find the median for a given day+hour out of an aggregate.by_hour list.
// Returns { median, samples } or null.
function lookupSlot(byHour, dayIdx, hour) {
  if (!Array.isArray(byHour)) return null;
  const slot = byHour.find((x) => x.day === dayIdx && x.hour === hour);
  if (!slot || slot.median == null) return null;
  return { median: slot.median, samples: slot.samples || 0 };
}

function CompareRow({ entry, language, slug, lane, crossingBase = '/crossing' }) {
  const { crossing, distanceKm, currentWait, vsTypical } = entry;

  let deltaLine = null;
  if (vsTypical && Number.isFinite(vsTypical.delta)) {
    const d = vsTypical.delta;
    if (Math.abs(d) < 5) {
      deltaLine = language === 'en'
        ? `near typical (median ${vsTypical.median} min)`
        : `cerca del típico (mediana ${vsTypical.median} min)`;
    } else if (d > 0) {
      deltaLine = language === 'en'
        ? `+${d} min vs typical (median ${vsTypical.median} min)`
        : `+${d} min vs. típico (mediana ${vsTypical.median} min)`;
    } else {
      deltaLine = language === 'en'
        ? `${d} min vs typical (median ${vsTypical.median} min)`
        : `${d} min vs. típico (mediana ${vsTypical.median} min)`;
    }
  }

  return (
    <Link
      to={withLane(`${crossingBase}/${slug}/`, lane)}
      className="block group"
    >
      <div className="flex items-center justify-between gap-3 p-3 rounded-md border border-slate-200 dark:border-gray-700 hover:bg-slate-50 dark:hover:bg-gray-800 transition-colors">
        <div className="min-w-0 flex-1">
          <div className="font-medium text-sm text-slate-900 dark:text-white truncate group-hover:underline">
            {crossing.name}
          </div>
          <div className="text-xs text-slate-500 mt-0.5 flex items-center gap-2 flex-wrap">
            <span>{crossing.state}</span>
            <span aria-hidden="true">·</span>
            <span>{formatDistance(distanceKm, language)}</span>
            {deltaLine && (
              <>
                <span aria-hidden="true">·</span>
                <span className={
                  vsTypical && vsTypical.delta > 5
                    ? 'text-rose-600 dark:text-rose-400'
                    : vsTypical && vsTypical.delta < -5
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-slate-500'
                }>
                  {deltaLine}
                </span>
              </>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <div className="text-right">
            <div className="text-base font-semibold text-slate-900 dark:text-white tabular-nums">
              {currentWait == null ? '—' : currentWait}
            </div>
            <div className="text-[10px] uppercase tracking-wide text-slate-500">
              {currentWait == null
                ? (language === 'en' ? 'no data' : 'sin datos')
                : (language === 'en' ? 'min' : 'min')}
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-slate-600 dark:group-hover:text-slate-200" />
        </div>
      </div>
    </Link>
  );
}

export default function CrossingDetail({ forcedLang = null } = {}) {
  const { slug } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const lane = normalizeLane(searchParams.get('lane'));
  const changeLane = value => {
    const next = new URLSearchParams(searchParams);
    next.set('lane', normalizeLane(value));
    navigate({ search: next.toString(), hash });
  };
  const [state, setState] = useState({
    crossings: [],
    isLoading: true,
    source: null,
    fetchedAt: null,
  });
  const [aggregate, setAggregate] = useState(null);
  const [timeline, setTimeline] = useState(null);
  const recentEntries = recentTimelineEntries(timeline?.entries);
  const [nearbyAggregates, setNearbyAggregates] = useState({}); // { port_number: aggregate|null }
  const [embedOpen, setEmbedOpen] = useState(false);
  const [anomalies, setAnomalies] = useState(null);
  const storedLanguage = usePersistentLanguage();
  const isSpanishRoute = forcedLang === 'es';
  const language = forcedLang || storedLanguage;
  const crossingBase = isSpanishRoute ? '/cruce' : '/crossing';
  const [favoriteError, setFavoriteError] = useState(false);
  const [favorites, setFavorites] = useState(readFavorites);

  const toggleFavorite = (portNumber) => {
    const adding = !favorites.includes(portNumber);
    const next = adding
      ? [...favorites, portNumber]
      : favorites.filter((number) => number !== portNumber);
    try {
      localStorage.setItem('borderPulse_favorites', JSON.stringify(next));
    } catch {
      setFavoriteError(true);
      return;
    }
    setFavorites(next);
    setFavoriteError(false);
    track('favorite-toggle', { action: adding ? 'add' : 'remove', source: 'crossing-detail' });
  };

  // Initial guess is browser-local; once the crossing loads, todayIdx below
  // switches to the port's timezone and the reset effect re-syncs selectedDay.
  const [selectedDay, setSelectedDay] = useState(() => new Date().getDay());

  useEffect(() => {
    return subscribeToBorderData(data => {
      setState({
        crossings: data.crossings || [],
        isLoading: false,
        source: data.source,
        fetchedAt: data.timestamp,
      });
    });
  }, []);

  // Fetch anomaly feed once; silently skip if it 404s (cron hasn't written
  // anomalies.json yet) so the page renders normally without it.
  useEffect(() => {
    let cancelled = false;
    fetch('/data/anomalies.json')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (!cancelled) setAnomalies(d); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);

  const { crossing, portToSlug } = useMemo(() => {
    if (!state.crossings.length) return { crossing: null, portToSlug: {} };
    const { slugToPort, portToSlug } = buildSlugMap(state.crossings);
    const port = slugToPort[slug];
    const c = port ? state.crossings.find((x) => x.port_number === port) : null;
    return { crossing: c, portToSlug };
  }, [state.crossings, slug]);

  const canonicalSlug = crossing ? (portToSlug[crossing.port_number] || slug) : slug;
  const { hash, search } = useLocation();
  const loadedPort = crossing?.port_number;
  useEffect(() => {
    const target = hash === '#cameras' || hash === '#trends' ? hash.slice(1) : null;
    if (!target || !loadedPort) return;
    const frame = requestAnimationFrame(() => document.getElementById(target)?.scrollIntoView());
    return () => cancelAnimationFrame(frame);
  }, [hash, loadedPort, aggregate]);

  // Aggregate buckets are port-local; evaluate "today"/"now" in the port's
  // timezone once the crossing is known.
  const { day: todayIdx, hour: currentHour } = useMemo(
    () => (crossing ? nowInPortTz(crossing) : { day: new Date().getDay(), hour: new Date().getHours() }),
    [crossing],
  );

  // Reset selected day to today's day-of-week whenever the crossing changes.
  useEffect(() => {
    setSelectedDay(todayIdx);
  }, [canonicalSlug, todayIdx]);

  useEffect(() => {
    if (!slug || !crossing || !canonicalSlug) return;
    let cancelled = false;
    setAggregate(null);
    setTimeline(null);

    fetch(`/data/aggregates/${canonicalSlug}.json`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!cancelled) setAggregate(data);
      })
      .catch(() => {
        if (!cancelled) setAggregate(null);
      });

    fetch('/data/timelines/index.json')
      .then((r) => (r.ok ? r.json() : null))
      .then((index) => {
        if (cancelled) return null;
        const hasTimeline = Array.isArray(index?.slugs) && index.slugs.includes(canonicalSlug);
        if (!hasTimeline) return null;
        return fetch(`/data/timelines/${canonicalSlug}.json`);
      })
      .then((r) => (r?.ok ? r.json() : null))
      .then((data) => {
        if (!cancelled) setTimeline(data);
      })
      .catch(() => {
        if (!cancelled) setTimeline(null);
      });

    return () => {
      cancelled = true;
    };
  }, [canonicalSlug, crossing, slug]);

  // Find the 2 nearest crossings (memoized) and fetch their aggregates.
  const nearestPicks = useMemo(() => {
    if (!crossing || !state.crossings.length) return [];
    return nearestCrossings(crossing, state.crossings, 2);
  }, [crossing, state.crossings]);

  useEffect(() => {
    if (!nearestPicks.length) {
      setNearbyAggregates({});
      return undefined;
    }
    let cancelled = false;
    setNearbyAggregates({});

    Promise.all(
      nearestPicks.map(async ({ crossing: c }) => {
        const s = portToSlug[c.port_number];
        if (!s) return [c.port_number, null];
        try {
          const r = await fetch(`/data/aggregates/${s}.json`);
          if (!r.ok) return [c.port_number, null];
          return [c.port_number, await r.json()];
        } catch {
          return [c.port_number, null];
        }
      }),
    ).then((entries) => {
      if (cancelled) return;
      setNearbyAggregates(Object.fromEntries(entries));
    });

    return () => {
      cancelled = true;
    };
  }, [nearestPicks, portToSlug]);

  useEffect(() => {
    if (!crossing) return;
    const cameraKind = cameraSourceFor(crossing.port_number)?.kind;
    const title = crossingSearchTitle(crossing, language, cameraKind);
    const desc = crossingSearchDescription(crossing, language, { bestHour: aggregate?.overall_best_hour ?? null, hasCameras: Boolean(cameraKind) });
    const url = `https://borderpulse.com${crossingBase}/${canonicalSlug}/`;
    const ogImage = `https://borderpulse.com/og/${isSpanishRoute ? 'cruce/' : ''}${canonicalSlug}.png`;
    updatePageMeta({ title, description: desc, ogTitle: title, ogDescription: desc, ogImage, ogUrl: url, canonical: url, ...(isSpanishRoute ? { lang: 'es' } : {}) });
    return () => resetPageMeta();
  }, [aggregate, canonicalSlug, crossing, crossingBase, isSpanishRoute, language]);

  if (state.isLoading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <div className="text-center">
          <RefreshCw className="w-8 h-8 animate-spin mx-auto mb-3 text-slate-400" />
          <p className="text-sm text-slate-500">
            {language === 'en' ? 'Loading…' : 'Cargando…'}
          </p>
        </div>
      </div>
    );
  }

  if (!crossing) {
    return <Navigate to="/" replace />;
  }

  if (canonicalSlug && slug !== canonicalSlug) {
    return <Navigate to={`${crossingBase}/${canonicalSlug}/${search}${hash}`} replace />;
  }

  const hoursSummary = getHoursSummary(crossing, language);
  const faqs = faqItems(crossing, aggregate, language);

  // Hourly chart data for the selected day.
  const dayHours = aggregate?.by_hour?.filter((h) => h.day === selectedDay) || [];
  const bestForSelected = pickLightestHour(crossing, aggregate?.by_hour, selectedDay);
  const isViewingToday = selectedDay === todayIdx;

  // Build the 2 nearby compare entries with current wait + vs-typical delta.
  const compareEntries = nearestPicks.map(({ crossing: c, distanceKm }) => {
    const wait = getWaitMinutes(c, 'northbound');
    const agg = nearbyAggregates[c.port_number];
    const slot = lookupSlot(agg?.by_hour, todayIdx, currentHour);
    let vsTypical = null;
    if (slot && !isSparseCell(slot) && wait != null) {
      vsTypical = { median: slot.median, samples: slot.samples, delta: wait - slot.median };
    }
    return {
      crossing: c,
      distanceKm,
      currentWait: wait,
      vsTypical,
    };
  });
  const isSanYsidro = canonicalSlug === 'san-ysidro';
  const isSantaTeresa = String(crossing.port_number) === '240801';
  const lowerCompareEntries = isSanYsidro
    ? compareEntries.filter(({ crossing: c }) => portToSlug[c.port_number] !== 'otay-mesa')
    : compareEntries;
  const lowerComparePairs = comparePairsFor(canonicalSlug)
    .filter(({ otherSlug }) => !isSanYsidro || otherSlug !== 'otay-mesa');
  const otayMesa = isSanYsidro
    ? state.crossings.find((c) => portToSlug[c.port_number] === 'otay-mesa')
    : null;

  return (
    <div className="p-3 sm:p-4 lg:p-6 max-w-[1100px] mx-auto">
      <div className="mb-3 flex items-center justify-between gap-2">
        <Button asChild variant="ghost" size="sm" className="gap-1 min-h-11 -ml-2">
          <Link to={withLane(`${isSpanishRoute ? '/es/' : '/'}?area=all`, lane)}>
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="text-xs">
              {language === 'en' ? 'All crossings' : 'Todos los cruces'}
            </span>
          </Link>
        </Button>
        <div className="flex items-center gap-2">
          {canonicalSlug && (
            <Button asChild variant="outline" size="sm" className="min-h-11 text-xs">
              <Link to={withLane(`/${isSpanishRoute ? 'crossing' : 'cruce'}/${canonicalSlug}/`, lane)}>
                {isSpanishRoute ? 'English' : 'Español'}
              </Link>
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            className="gap-1 min-h-11 text-xs"
            onClick={() => setEmbedOpen(true)}
          >
            <Code className="w-3.5 h-3.5" />
            {language === 'en' ? 'Embed this' : 'Insertar'}
          </Button>
        </div>
      </div>

      <header className="mb-4">
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
          {crossingSearchHeading(crossing, language)}
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-1 flex items-center gap-3 flex-wrap">
          <span className="inline-flex items-center gap-1">
            <MapPin className="w-3.5 h-3.5" />
            {crossing.state} · {crossing.border}
          </span>
          <span className="inline-flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" />
            {hoursSummary}
          </span>
        </p>
        <p className="text-xs text-slate-500 mt-2">
          {language === 'en'
            ? `Northbound wait times at ${crossing.name} are pulled from U.S. Customs and Border Protection on a regular schedule. Southbound estimates are currently paused.`
            : `Los tiempos de espera hacia EE.UU. en ${crossing.name} se obtienen de U.S. Customs and Border Protection con regularidad. Las estimaciones hacia México están pausadas.`}
        </p>
      </header>

      {isSantaTeresa && <SantaTeresaActions slug={canonicalSlug} language={language} />}

      <div className="mb-3"><LaneSelector lane={lane} onChange={changeLane} language={language} /></div>
      <div className="mb-6">
        <BorderCrossingCard
          selectedLane={lane}
          crossing={crossing}
          language={language}
          index={0}
          selectedDirection="northbound"
          snapshotAt={state.fetchedAt}
          isFavorite={favorites.includes(crossing.port_number)}
          onToggleFavorite={toggleFavorite}
        />
        {/* Value first: the gated next-hour call sits right under the live answer. */}
        <WaitForecast crossing={crossing} slug={canonicalSlug} language={language} lane={lane} snapshotAt={state.fetchedAt} />
        <WaitAlert crossing={crossing} slug={canonicalSlug} language={language} lane={lane} displayName={crossingDisplayName(crossing, language)} />
        {favoriteError ? (
          <p className="mt-2 text-xs text-amber-700 dark:text-amber-300" role="status">
            {language === 'en'
              ? 'Your browser could not save this change. Allow site storage and try again.'
              : 'Tu navegador no pudo guardar este cambio. Permite el almacenamiento del sitio e inténtalo de nuevo.'}
          </p>
        ) : favorites.includes(crossing.port_number) && (
          <p className="mt-2 text-xs text-emerald-700 dark:text-emerald-300" role="status">
            {language === 'en'
              ? 'Saved on this device. This crossing appears first on the dashboard.'
              : 'Guardado en este dispositivo. Este cruce aparece primero en el panel principal.'}
          </p>
        )}
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-4">
        <Link to={withLane(`${isSpanishRoute ? '/es/' : '/'}?area=all&port=${encodeURIComponent(crossing.port_number)}`, lane)} className="inline-flex min-h-11 max-w-full items-center gap-1 text-sm font-medium text-emerald-700 hover:underline dark:text-emerald-400">
          {language === 'es' ? 'Ver en el mapa fronterizo' : 'View on the border map'}
          <ArrowRight className="w-3 h-3 shrink-0" />
        </Link>
        <Link to={`${isSpanishRoute ? '/es/atlas/' : '/atlas/'}?corridor=mx&port=${encodeURIComponent(crossing.port_number)}`} className="inline-flex min-h-11 max-w-full items-center gap-1 text-sm font-medium text-slate-700 hover:underline dark:text-slate-300">
          {language === 'es' ? 'Ver en el Atlas 3D' : 'Explore on 3D Atlas'}
          <ArrowRight className="w-3 h-3 shrink-0" />
        </Link>
      </div>

      {(() => {
        const coords = getCrossingCoords(crossing);
        const externalMaps = coords ? mapAppLinks(coords.lat, coords.lng, crossingDisplayName(crossing, language)) : [];
        if (!externalMaps.length) return null;
        return (
          <div className="mb-5">
            <div className="flex flex-wrap items-center gap-2" role="group" aria-label={language === 'es' ? 'Abrir en tu app de mapas' : 'Open in your map app'}>
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                {language === 'es' ? 'Abrir en:' : 'Open in:'}
              </span>
              {externalMaps.map((app) => (
                <Button key={app.id} asChild variant="outline" size="sm" className="min-h-11 text-xs">
                  <a href={app.href} target="_blank" rel="noopener noreferrer">
                    <span>{app.name}</span>
                    <ExternalLink className="h-3.5 w-3.5 ml-1.5" aria-hidden="true" />
                  </a>
                </Button>
              ))}
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {language === 'es'
                ? 'Ubicación aproximada de la garita. Verifica el acceso a tu carril en tu app de mapas.'
                : 'Approximate port location. Confirm your lane approach in your map app.'}
            </p>
          </div>
        );
      })()}

      {isSanYsidro && (
        <SanYsidroDecision
          sanYsidro={crossing}
          otayMesa={otayMesa}
          fetchedAt={state.fetchedAt}
          language={language}
        />
      )}

      <CrossingShare lane={lane} crossingBase={crossingBase} key={`${canonicalSlug}:${lane}:${language}`} name={crossing.name} slug={canonicalSlug} language={language} />

      <Suspense fallback={null}>
        <CrossingPhotoCard
          crossing={crossing}
          slug={canonicalSlug}
          language={language}
          lane={lane}
          crossingBase={crossingBase}
          aggregate={aggregate}
          fetchedAt={state.fetchedAt}
        />
      </Suspense>

      <div id="cameras" className="scroll-mt-20">
        <CrossingCameras key={canonicalSlug} crossing={crossing} language={language} />
      </div>

      <HistoricalPattern feed={anomalies} slug={canonicalSlug} crossing={crossing} language={language} />

      {(() => {
        // "Latest lane reports" — always-on per-lane breakout for this port.
        // Filters to lanes CBP currently reports with a real delay value;
        // hides "Update Pending" stubs and null lanes that don't apply here.
        const L = crossing.lanes || {};
        const isReporting = (d) =>
          d && typeof d.delay_minutes === 'number' && d.status !== 'Update Pending';
        const rows = [
          { key: 'passenger_standard', icon: Car,   label: { en: 'Standard',     es: 'Estándar' },     data: L.passenger_standard },
          { key: 'passenger_ready',    icon: Car,   label: { en: 'Ready Lane',   es: 'Ready Lane' },   data: L.passenger_ready },
          { key: 'passenger_sentri',   icon: Car,   label: { en: 'SENTRI',       es: 'SENTRI' },       data: L.passenger_sentri },
          { key: 'pedestrian_standard',icon: User,  label: { en: 'Pedestrian',   es: 'Peatones' },     data: L.pedestrian_standard },
          { key: 'pedestrian_ready',   icon: User,  label: { en: 'Pedestrian Ready', es: 'Peatones Ready' }, data: L.pedestrian_ready },
          { key: 'commercial_standard',icon: Truck, label: { en: 'Commercial',   es: 'Comercial' },    data: L.commercial_standard },
          { key: 'commercial_fast',    icon: Truck, label: { en: 'FAST',         es: 'FAST' },         data: L.commercial_fast },
        ].filter((r) => isReporting(r.data));
        if (rows.length === 0) return null;
        return (
          <section className="mb-6">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white mb-2">
              {language === 'en' ? 'Latest lane reports' : 'Últimos reportes por carril'}
            </h2>
            <p className="text-xs text-slate-500 mb-3">
              {language === 'en'
                ? `Per-lane delay and number of lanes open at ${crossing.name}, as reported by CBP. Report times may differ from the data fetch time. Northbound only.`
                : `Demora por carril y número de carriles abiertos en ${crossing.name}, según CBP. La hora del reporte puede diferir de la hora de consulta. Solo hacia EE.UU.`}
            </p>
            <div className="rounded-md border border-slate-200 bg-slate-50 p-2.5 divide-y divide-slate-200">
              {rows.map((r) => (
                <LaneRow key={r.key} icon={r.icon} label={r.label} data={r.data} language={language} />
              ))}
            </div>
          </section>
        );
      })()}

      {/* One commercial spot per page: a sponsor replaces the network ad. */}
      {sponsorForPort(crossing.port_number)
        ? <SponsoredCard sponsor={sponsorForPort(crossing.port_number)} placement={`crossing-${canonicalSlug}`} language={language} />
        : <AdsterraBanner label={language === 'en' ? 'Advertisement' : 'Publicidad'} language={language} />}
      {!cityForPort(crossing.port_number) && reportCityForSlug(canonicalSlug) && (
        <p className="-mt-3 mb-6 text-sm">
          <Link to={`/${language === 'es' ? 'ciudad' : 'city'}/${reportCityForSlug(canonicalSlug).id}/`} className="inline-flex min-h-11 items-center text-emerald-700 underline dark:text-emerald-400">
            {language === 'es' ? `Todos los cruces de ${reportCityForSlug(canonicalSlug).name} hoy` : `All ${reportCityForSlug(canonicalSlug).name} crossings today`}
          </Link>
        </p>
      )}
      {cityForPort(crossing.port_number) && (
        <p className="-mt-3 mb-6 text-sm">
          <Link to={`/${language === 'es' ? 'ciudad' : 'city'}/${cityForPort(crossing.port_number).id}/`} className="inline-flex min-h-11 items-center text-emerald-700 underline dark:text-emerald-400">
            {language === 'es' ? `Negocios en ${cityForPort(crossing.port_number).name}` : `Businesses in ${cityForPort(crossing.port_number).name}`}
          </Link>
          {cityForPort(crossing.port_number).medicalGuide && (
            <>
              <span aria-hidden="true" className="mx-2 text-slate-400">·</span>
              <Link to={`/blog/${cityForPort(crossing.port_number).medicalGuide[language === 'es' ? 'es' : 'en']}/`} className="inline-flex min-h-11 items-center text-emerald-700 underline dark:text-emerald-400">
                {language === 'es' ? `Dentista, farmacia o médico en ${cityForPort(crossing.port_number).name}` : `Dentist, pharmacy or doctor in ${cityForPort(crossing.port_number).name}`}
              </Link>
            </>
          )}
        </p>
      )}
      <TripGuideLinks city={tripGuideCityForPort(crossing.port_number)} lang={language} className={cityForPort(crossing.port_number) ? '-mt-5 mb-6' : '-mt-3 mb-6'} />

      {aggregate && aggregate.by_hour && aggregate.by_hour.length > 0 && (
        <section id="trends" className="mb-6 scroll-mt-20">
          <div className="flex items-baseline justify-between gap-3 flex-wrap mb-2">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              {language === 'en'
                ? `Typical wait by hour (${DAY_LABELS.en[selectedDay]})`
                : `Espera típica por hora (${DAY_LABELS.es[selectedDay]})`}
            </h2>
            <Link
              to={`/best-time/${canonicalSlug}/`}
              className="text-xs sm:text-sm text-emerald-700 dark:text-emerald-400 font-medium hover:underline inline-flex items-center gap-1"
            >
              {language === 'en' ? 'Best time to cross →' : 'Mejor hora para cruzar →'}
            </Link>
          </div>
          {bestForSelected && (
            <p className="text-xs sm:text-sm text-emerald-700 dark:text-emerald-400 font-medium mb-2">
              {language === 'en'
                ? `Historical lightest hour (${DAY_LABELS.en[selectedDay]}): ${formatHour12(bestForSelected.hour, 'en')} (median ${bestForSelected.median} min)`
                : `Hora histórica más ligera (${DAY_LABELS.es[selectedDay]}): ${formatHour12(bestForSelected.hour, 'es')} (mediana ${bestForSelected.median} min)`}
            </p>
          )}
          <p className="text-xs text-slate-500 mb-3">
            {language === 'en'
              ? `Median standard-passenger wait by hour, last 30 days at ${crossing.name}. Full local weekday, including hours already passed—not a forecast for the rest of today.`
              : `Mediana de espera de auto estándar por hora, últimos 30 días en ${crossing.name}. Día local completo, incluidas horas que ya pasaron; no es un pronóstico para lo que queda de hoy.`}
          </p>

          <div
            role="tablist"
            aria-label={language === 'en' ? 'Day of week' : 'Día de la semana'}
            className="flex flex-wrap gap-1.5 mb-3"
          >
            {DAY_PILL_ORDER.map((dIdx) => {
              const isActive = dIdx === selectedDay;
              const isToday = dIdx === todayIdx;
              return (
                <button
                  key={dIdx}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setSelectedDay(dIdx)}
                  className={[
                    'min-h-11 min-w-11 px-2.5 rounded-full text-xs font-medium border transition-colors',
                    isActive
                      ? 'bg-emerald-700 text-white border-emerald-700'
                      : 'bg-white dark:bg-gray-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-gray-700 hover:bg-slate-50 dark:hover:bg-gray-800',
                  ].join(' ')}
                >
                  {DAY_LABELS[language][dIdx]}
                  {isToday && (
                    <span className="ml-1 text-xs">
                      {language === 'en' ? '·today' : '·hoy'}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <Card>
            <CardContent className="p-3 sm:p-4">
              <div className="grid grid-cols-6 sm:grid-cols-12 gap-1">
                {Array.from({ length: 24 }, (_, h) => {
                  const slot = dayHours.find((x) => x.hour === h);
                  const samples = slot?.samples || 0;
                  const sparse = isSparseCell(slot);
                  const val = sparse ? null : slot.median;
                  const isBest = !sparse && bestForSelected && bestForSelected.hour === h;
                  const isCurrent = isViewingToday && h === currentHour;

                  // Three-tier semantic color: green = quick (under 30m),
                  // amber = typical (30-60m), red = heavy (60m+). Matches
                  // the bars on /best-time. Mono-red gradient was hard to
                  // skim — every cell looked alarming regardless of value.
                  const tier = tierFor(val);
                  const bg = TIER_BG[tier];
                  const textColor = sparse ? 'text-slate-600' : tier === 'heavy' ? 'text-white' : 'text-slate-950';

                  // Ring layering: current hour (sky) wins; otherwise best (emerald).
                  const ringClass = isCurrent
                    ? 'ring-2 ring-offset-1 ring-sky-500 dark:ring-offset-gray-900'
                    : isBest
                    ? 'ring-2 ring-slate-900 dark:ring-white'
                    : '';

                  // Name the smoothing window in the tooltip when one was used.
                  // The cell is labelled with a single hour but the estimate can
                  // pool up to two hours either side, and the number of samples
                  // only makes sense next to the span it was drawn from.
                  const w = slot?.window_hours || 0;
                  const span = w > 0
                    ? `${formatHour12((h - w + 24) % 24, language)}-${formatHour12((h + w) % 24, language)}`
                    : formatHour12(h, language);
                  const title = sparse
                    ? (language === 'en' ? 'Not enough data' : 'Datos insuficientes')
                    : `${formatHour12(h, language)} · ${language === 'en' ? 'median' : 'mediana'} ${val} min · n=${samples}${w > 0 ? ` (${span})` : ''}`;

                  return (
                    <div key={h} className="flex flex-col items-center gap-1">
                      <div
                        className={`w-full h-10 rounded flex items-center justify-center ${ringClass}`}
                        style={{ background: bg }}
                        title={title}
                        role="img"
                        aria-label={title}
                      >
                        <span className={`text-xs font-semibold tabular-nums ${textColor}`}>
                          {sparse ? '' : `${val}m`}
                        </span>
                      </div>
                      <span
                        className={`text-xs tabular-nums ${
                          isCurrent
                            ? 'text-sky-700 dark:text-sky-400 font-semibold'
                            : 'text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {formatHourCompact(h)}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block w-3 h-3 rounded" style={{ background: TIER_BG.good }} />
                  {language === 'en' ? 'Quick (under 30m)' : 'Rápido (menos de 30m)'}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block w-3 h-3 rounded" style={{ background: TIER_BG.typical }} />
                  {language === 'en' ? 'Typical (30 to 60m)' : 'Típico (30 a 60m)'}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block w-3 h-3 rounded" style={{ background: TIER_BG.heavy }} />
                  {language === 'en' ? 'Heavy (60m+)' : 'Pesado (60m+)'}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block w-3 h-3 rounded bg-slate-200 dark:bg-gray-700" />
                  {language === 'en' ? 'Not enough data' : 'Datos insuficientes'}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block w-3 h-3 rounded ring-2 ring-sky-500" />
                  {language === 'en' ? 'Now' : 'Ahora'}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block w-3 h-3 rounded ring-2 ring-slate-900 dark:ring-white" />
                  {language === 'en' ? 'Lightest' : 'Más ligero'}
                </span>
              </div>
            </CardContent>
          </Card>
        </section>
      )}

      {recentEntries.length > 0 && (
        <section className="mb-6">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white mb-1">
            {language === 'en' ? 'Recent at this crossing' : 'Reciente en este cruce'}
          </h2>
          <p className="text-xs text-slate-500 mb-3">
            {language === 'en'
              ? `From public news and government feeds, published within the past ${RECENT_TIMELINE_DAYS} days. ${recentEntries.length} item${recentEntries.length === 1 ? '' : 's'}.`
              : `De noticias públicas y fuentes gubernamentales, publicadas en los últimos ${RECENT_TIMELINE_DAYS} días. ${recentEntries.length} entrada${recentEntries.length === 1 ? '' : 's'}.`}
          </p>
          <div className="space-y-3">
            {recentEntries.map((e) => (
              <Card key={e.id || e.url}>
                <CardContent className="p-4">
                  <div className="flex items-baseline justify-between gap-3 mb-1">
                    <span className="text-[11px] uppercase tracking-wide text-emerald-700 dark:text-emerald-400 font-semibold">
                      {e.source_name}
                    </span>
                    {e.published_at && (
                      <span className="text-xs tabular-nums text-slate-600 dark:text-slate-300">
                        {new Date(e.published_at).toLocaleDateString(
                          language === 'es' ? 'es-MX' : 'en-US',
                          { year: 'numeric', month: 'short', day: 'numeric' },
                        )}
                      </span>
                    )}
                  </div>
                  <h3 className="font-medium text-sm text-slate-900 dark:text-white mb-1 leading-snug">
                    <a
                      href={e.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:underline"
                    >
                      {e.title}
                    </a>
                  </h3>
                  {e.summary && (
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {e.summary}
                    </p>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      )}

      <section className="mb-6">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white mb-3">
          {language === 'en' ? 'Frequently asked' : 'Preguntas frecuentes'}
        </h2>
        <div className="space-y-3">
          {faqs.map((f, i) => (
            <Card key={i}>
              <CardContent className="p-4">
                <h3 className="font-medium text-sm text-slate-900 dark:text-white mb-1">{f.q}</h3>
                <p className="text-sm text-slate-600 dark:text-slate-300">{f.a}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {lowerCompareEntries.length > 0 && (
        <section className="mb-6">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white mb-1">
            {language === 'en' ? 'Compare with nearby crossings' : 'Compara con cruces cercanos'}
          </h2>
          <p className="text-xs text-slate-500 mb-3">
            {language === 'en'
              ? 'Closest by straight-line distance. Standard-passenger wait times.'
              : 'Más cercanos en línea recta. Esperas de auto estándar.'}
          </p>
          <div className="space-y-2">
            {lowerCompareEntries.map((entry) => {
              const s = portToSlug[entry.crossing.port_number];
              if (!s) return null;
              return (
                <CompareRow
                  key={entry.crossing.port_number}
                  entry={entry}
                  language={language}
                  slug={s}
                  lane={lane}
                  crossingBase={crossingBase}
                />
              );
            })}
          </div>
          {lowerComparePairs.length > 0 && (
            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs">
              <span className="text-slate-500">
                {language === 'en' ? 'Side-by-side comparisons:' : 'Comparaciones lado a lado:'}
              </span>
              {lowerComparePairs.map(({ otherSlug, path }) => {
                const other = state.crossings.find((c) => portToSlug[c.port_number] === otherSlug);
                if (!other) return null;
                return (
                  <Link
                    key={path}
                    to={path}
                    className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-medium hover:underline"
                  >
                    {language === 'en' ? 'vs' : 'vs'} {other.name}
                    <ArrowRight className="w-3 h-3" />
                  </Link>
                );
              })}
            </div>
          )}
          {hasPedestrianLane(crossing) && !isSanYsidro && !isSantaTeresa && (
            <div className="mt-2 text-xs">
              <Link
                to={`/walk-or-drive/${canonicalSlug}/`}
                className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-medium hover:underline"
              >
                {language === 'en' ? `Walk or drive across ${crossing.name}?` : `¿Cruzar a pie o en auto en ${crossing.name}?`}
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
          )}
        </section>
      )}

      <footer className="text-xs text-slate-500 border-t border-slate-200 dark:border-gray-700 pt-3">
        {language === 'en' ? 'Source: ' : 'Fuente: '}
        <a href={state.source?.url || 'https://bwt.cbp.gov/'} className="underline" target="_blank" rel="noopener noreferrer">
          {state.source?.name || 'U.S. Customs and Border Protection'}
        </a>
      </footer>

      <EmbedSnippetModal
        open={embedOpen}
        onOpenChange={setEmbedOpen}
        slug={canonicalSlug}
        label={crossing.name}
        language={language}
      />
    </div>
  );
}
