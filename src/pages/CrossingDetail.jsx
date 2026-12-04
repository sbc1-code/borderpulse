import React, { Suspense, useEffect, useMemo, useState } from 'react';
import { useParams, useLocation, useSearchParams, useNavigate, Link, Navigate } from 'react-router-dom';
import { ArrowLeft, RefreshCw, ChevronRight, Code, Car, User, Truck, ExternalLink, MapPin, Star } from 'lucide-react';
import { normalizeLane, withLane, laneLabel } from '@/lib/laneContext';
import AnswerCard from '@/components/crossing/AnswerCard';
import LaneRow from '@/components/dashboard/LaneRow';
import CrossingShare, { ACTION_TILE, ACTION_TILE_PRIMARY, ACTION_TEXT } from '@/components/dashboard/CrossingShare';
const CrossingPhotoCard = React.lazy(() => import('@/components/dashboard/CrossingPhotoCard'));
// Cameras load on demand, only for crossings that have them (crossing page JS budget).
const CrossingCameras = React.lazy(() => import('@/components/dashboard/CrossingCameras'));
// The embed dialog brings the dialog library with it; load it on first use.
const EmbedSnippetModal = React.lazy(() => import('@/components/dashboard/EmbedSnippetModal'));
import { cameraSourceFor } from '@/lib/cameras';
import { crossingDisplayName } from '@/lib/crossingNames';
import { crossingSearchDescription, crossingSearchHeading, crossingSearchTitle } from '@/lib/crossingSeo';
import SantaTeresaActions from '@/components/dashboard/SantaTeresaActions';
import { subscribeToBorderData } from '@/lib/liveDataSubscription';
import { buildSlugMap } from '@/lib/slugs';
import { getHoursSummary, getPortTimezone, nowInPortTz } from '@/components/utils/crossingMeta';
import { updatePageMeta, resetPageMeta } from '@/lib/seo';
import { nearestCrossings, getCrossingCoords } from '@/lib/geo';
import { mapAppLinks } from '@/lib/mapLinks';
import { comparePairsFor } from '@/lib/comparePairs';
import { usePersistentLanguage } from '@/lib/useLanguage';
import { readFavorites } from '@/lib/browserStorage';
import HistoricalPattern from '@/components/dashboard/HistoricalPattern';
import WaitForecast from '@/components/dashboard/WaitForecast';
import InstallPrompt from '@/components/dashboard/InstallPrompt';
import WaitAlert from '@/components/dashboard/WaitAlert';
import { recentTimelineEntries, RECENT_TIMELINE_DAYS } from '@/lib/timelineFreshness';
import { isSparseCell } from '@/lib/aggregates';
import { availableLaneWait, hasPedestrianLane } from '@/lib/crossingAvailability';
import { pickLightestHour } from '@/lib/recommendations';
import { track } from '@/lib/analytics';
import AdsterraBanner from '@/components/ads/AdsterraBanner';
import BottomAdSlot from '@/components/ads/BottomAdSlot';
import SponsoredCard from '@/components/sponsors/SponsoredCard';
import { sponsorForPort, cityForPort, tripGuideCityForPort } from '@/lib/sponsors';
import { reportCityForSlug } from '@/lib/reportCities';
import { reportAge } from '@/lib/reportAge';
import { WAIT_STATUS, waitStatusKey } from '@/lib/waitStatus';
import { crossingShareText } from '@/lib/shareText';
import { syncMyCrossing, writeSavedLane } from '@/lib/myCrossing';
import { missingWaitReason } from '@/lib/laneState';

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

// The hourly chart uses the same scale and words as the live number
// (src/lib/waitStatus.js): under 15 light, 15 to 44 moderate, 45 or more heavy.
function tierFor(val) {
  return val == null ? 'unknown' : waitStatusKey(val);
}

function faqItems(crossing, aggregate, lang) {
  const name = crossing.name;
  const hours = crossing.hours || (lang === 'en' ? 'check official CBP hours' : 'consultar horario oficial de CBP');
  const out = [];

  out.push({
    q: lang === 'en' ? `What are the current wait times at ${name}?` : `¿Cuáles son los tiempos de espera actuales en ${name}?`,
    a: lang === 'en'
      ? `Border Pulse pulls the latest wait time for ${name} from U.S. Customs and Border Protection on a regular schedule. Check the lane report clock and retrieval age shown above.`
      : `Border Pulse toma el tiempo de espera más reciente de ${name} de U.S. Customs and Border Protection con regularidad. Consulta arriba la hora del reporte de CBP por carril y hace cuánto se consultó.`,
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

const DAY_FULL = {
  en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  es: ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'],
};

const RX_GUIDE = {
  en: 'bringing-prescription-medication-back-from-mexico',
  es: 'traer-medicamentos-con-receta-de-mexico',
};

// CBP posts northbound waits only. Searchers at San Luis ask for the line to
// leave for Mexico ("fila para salir a México"), so both San Luis pages point
// to the southbound guide.
const SOUTHBOUND_GUIDE = {
  '260801': { en: 'southbound-line-san-luis-arizona-to-mexico', es: 'fila-para-salir-a-mexico-san-luis-arizona' },
  '260802': { en: 'southbound-line-san-luis-arizona-to-mexico', es: 'fila-para-salir-a-mexico-san-luis-arizona' },
};

// CBP writes "At 5:00 pm PST". In a tight row the "At" is noise.
const shortClock = (updateTime) => String(updateTime || '').replace(/^\s*at\s+/i, '').trim();

function SectionTitle({ children, sub }) {
  return (
    <div className="mb-2">
      <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">{children}</h2>
      {sub && <p className="mt-0.5 text-xs leading-5 text-slate-600 dark:text-slate-300">{sub}</p>}
    </div>
  );
}

// One row of the "other crossings" list: the same lane the reader is viewing.
function NeighborRow({ neighbor, lane, language, crossingBase }) {
  const es = language === 'es';
  const { crossing: c, slug, label } = neighbor;
  const wait = availableLaneWait(c, lane);
  const report = c.lanes?.[lane];
  const older = wait != null && Boolean(reportAge(report?.update_time, getPortTimezone(c))?.older);
  const status = WAIT_STATUS[waitStatusKey(wait, { older })];
  const detail = wait == null
    ? `${laneLabel(lane, language)}: ${missingWaitReason(c, lane, language).toLowerCase()}`
    : [
      report?.update_time ? `CBP ${shortClock(report.update_time)}` : null,
      older ? (es ? 'reporte anterior' : 'older report') : null,
      typeof report?.lanes_open === 'number' ? `${report.lanes_open} ${es ? (report.lanes_open === 1 ? 'abierta' : 'abiertas') : 'open'}` : null,
    ].filter(Boolean).join(' · ');
  return (
    <Link
      to={withLane(`${crossingBase}/${slug}/`, lane)}
      onClick={() => track('crossing-open', { slug, source: 'neighbors', direction: 'northbound' })}
      className="flex min-h-14 items-center justify-between gap-3 border-b border-slate-100 py-2 last:border-b-0 dark:border-slate-800"
    >
      <span className="min-w-0">
        <span className="block truncate text-[15px] font-semibold text-slate-900 dark:text-white">{label}</span>
        <span className="block truncate text-xs text-slate-600 dark:text-slate-300">{detail}</span>
      </span>
      <span className="flex shrink-0 items-center gap-1">
        {wait == null
          ? <span className="text-sm text-slate-500 dark:text-slate-400">—</span>
          : <span className={`text-lg font-extrabold tabular-nums ${status.text}`}>{wait} min</span>}
        <ChevronRight aria-hidden="true" className="h-4 w-4 text-slate-400" />
      </span>
    </Link>
  );
}

function PlanLink({ to, title, sub, onClick }) {
  return (
    <Link to={to} onClick={onClick} className="flex min-h-14 items-center justify-between gap-3 border-b border-slate-100 py-2 last:border-b-0 dark:border-slate-800">
      <span className="min-w-0">
        <span className="block text-[15px] font-semibold text-slate-900 dark:text-white">{title}</span>
        {sub && <span className="block text-xs text-slate-600 dark:text-slate-300">{sub}</span>}
      </span>
      <ChevronRight aria-hidden="true" className="h-4 w-4 shrink-0 text-slate-400" />
    </Link>
  );
}

const PANEL = 'rounded-2xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-700 dark:bg-slate-900';

export default function CrossingDetail({ forcedLang = null } = {}) {
  const { slug } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { hash, search } = useLocation();
  const lane = normalizeLane(searchParams.get('lane'));
  const changeLane = (value) => {
    const next = new URLSearchParams(searchParams);
    next.set('lane', normalizeLane(value));
    // Remembered for the My crossing shortcut only; a plain URL stays standard.
    writeSavedLane(normalizeLane(value));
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
  const [embedOpen, setEmbedOpen] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const [anomalies, setAnomalies] = useState(null);
  const storedLanguage = usePersistentLanguage();
  const isSpanishRoute = forcedLang === 'es';
  const language = forcedLang || storedLanguage;
  const es = language === 'es';
  const crossingBase = isSpanishRoute ? '/cruce' : '/crossing';
  const homePath = isSpanishRoute ? '/es/' : '/';
  const [favoriteError, setFavoriteError] = useState(false);
  const [favorites, setFavorites] = useState(readFavorites);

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

  const { crossing, portToSlug, slugToPort } = useMemo(() => {
    if (!state.crossings.length) return { crossing: null, portToSlug: {}, slugToPort: {} };
    const maps = buildSlugMap(state.crossings);
    const port = maps.slugToPort[slug];
    const c = port ? state.crossings.find((x) => x.port_number === port) : null;
    return { crossing: c, portToSlug: maps.portToSlug, slugToPort: maps.slugToPort };
  }, [state.crossings, slug]);

  const canonicalSlug = crossing ? (portToSlug[crossing.port_number] || slug) : slug;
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

  const city = reportCityForSlug(canonicalSlug);

  // Other crossings from the same city, then the nearest ones, in the lane
  // being viewed. No extra requests: all of it is in the feed already loaded.
  const neighbors = useMemo(() => {
    if (!crossing || !state.crossings.length) return [];
    const out = [];
    const seen = new Set([crossing.port_number]);
    for (const [citySlug, label] of city?.crossings || []) {
      const c = state.crossings.find((row) => row.port_number === slugToPort[citySlug]);
      if (!c || seen.has(c.port_number)) continue;
      seen.add(c.port_number);
      out.push({ crossing: c, slug: citySlug, label });
    }
    if (out.length < 2) {
      for (const { crossing: c } of nearestCrossings(crossing, state.crossings, 3)) {
        const nearSlug = portToSlug[c.port_number];
        if (!nearSlug || seen.has(c.port_number) || out.length >= 2) continue;
        seen.add(c.port_number);
        out.push({ crossing: c, slug: nearSlug, label: c.name });
      }
    }
    return out;
  }, [city, crossing, portToSlug, slugToPort, state.crossings]);

  // Keep the site shell's "My crossing" shortcut in step with the saved list.
  useEffect(() => {
    if (!state.crossings.length) return;
    syncMyCrossing(favorites, state.crossings, portToSlug, (s) => reportCityForSlug(s)?.id || null);
  }, [favorites, portToSlug, state.crossings]);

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
    // Keyed so the page that follows is drawn fresh: React would otherwise reuse the spinner's
    // boxes for the back link, and the browser scores that move as a layout shift (0.016).
    return (
      <div key="loading" className="flex items-center justify-center h-[60vh]">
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

  const port = crossing.port_number;
  const saved = favorites.includes(port);
  const isMain = favorites[0] === port;
  const mainName = !isMain && favorites.length
    ? state.crossings.find((row) => row.port_number === favorites[0])?.name || null
    : null;

  const storeFavorites = (next) => {
    try {
      localStorage.setItem('borderPulse_favorites', JSON.stringify(next));
    } catch {
      setFavoriteError(true);
      return false;
    }
    setFavorites(next);
    setFavoriteError(false);
    return true;
  };
  const toggleSaved = () => {
    const adding = !saved;
    const next = adding ? [...favorites, port] : favorites.filter((number) => number !== port);
    if (!storeFavorites(next)) return;
    track('favorite-toggle', { action: adding ? 'add' : 'remove', source: 'crossing-detail' });
    if (adding) track('my-crossing-save', { slug: canonicalSlug, rank: next.length === 1 ? 'first' : 'also', source: 'crossing' });
  };
  const makeMain = () => {
    if (!storeFavorites([port, ...favorites.filter((number) => number !== port)])) return;
    track('my-crossing-save', { slug: canonicalSlug, rank: 'first', source: 'crossing' });
  };

  const hoursSummary = getHoursSummary(crossing, language);
  const faqs = faqItems(crossing, aggregate, language);
  const sponsor = sponsorForPort(port);
  const sponsorCity = cityForPort(port);
  const tripCity = tripGuideCityForPort(port);
  const isSanYsidro = canonicalSlug === 'san-ysidro';
  const isSantaTeresa = String(port) === '240801';
  const comparePairs = comparePairsFor(canonicalSlug);
  const selectedWait = availableLaneWait(crossing, lane);
  const selectedOlder = selectedWait != null && Boolean(reportAge(crossing.lanes?.[lane]?.update_time, getPortTimezone(crossing))?.older);
  const shareSummary = crossingShareText(crossing, lane, language, { older: selectedOlder });

  // Hourly chart data for the selected day.
  const dayHours = aggregate?.by_hour?.filter((h) => h.day === selectedDay) || [];
  const bestForSelected = pickLightestHour(crossing, aggregate?.by_hour, selectedDay);
  const isViewingToday = selectedDay === todayIdx;
  const nowSlot = dayHours.find((x) => x.hour === currentHour);

  const coords = getCrossingCoords(crossing);
  const externalMaps = coords ? mapAppLinks(coords.lat, coords.lng, crossingDisplayName(crossing, language)) : [];
  const cityTerm = city ? `${city.term.charAt(0).toUpperCase()}${city.term.slice(1)}` : '';
  // "Bridge of the Americas (BOTA)", not CBP's "El Paso - Bridge of the Americas (BOTA)".
  const shortName = city?.crossings.find(([citySlug]) => citySlug === canonicalSlug)?.[1] || crossing.name;
  const cityHref = city ? `/${es ? 'ciudad' : 'city'}/${city.id}/` : null;
  const guideClick = (guide, source) => () => track('guide-open', { slug: guide, source });

  // "Latest lane reports": always-on per-lane breakout for this port. Lanes
  // CBP currently reports with a real delay value; "Update Pending" stubs and
  // lanes that do not apply here are left out.
  const L = crossing.lanes || {};
  const isReporting = (d) => d && typeof d.delay_minutes === 'number' && d.status !== 'Update Pending';
  const laneRows = [
    { key: 'passenger_standard', icon: Car, label: { en: 'Standard', es: 'Estándar' }, data: L.passenger_standard },
    { key: 'passenger_ready', icon: Car, label: { en: 'Ready Lane', es: 'Ready Lane' }, data: L.passenger_ready },
    { key: 'passenger_sentri', icon: Car, label: { en: 'SENTRI', es: 'SENTRI' }, data: L.passenger_sentri },
    { key: 'pedestrian_standard', icon: User, label: { en: 'Pedestrian', es: 'Peatones' }, data: L.pedestrian_standard },
    { key: 'pedestrian_ready', icon: User, label: { en: 'Pedestrian Ready', es: 'Peatones Ready' }, data: L.pedestrian_ready },
    { key: 'commercial_standard', icon: Truck, label: { en: 'Commercial', es: 'Comercial' }, data: L.commercial_standard },
    { key: 'commercial_fast', icon: Truck, label: { en: 'FAST', es: 'FAST' }, data: L.commercial_fast },
  ].filter((r) => isReporting(r.data));

  return (
    <div key="page" className="mx-auto max-w-[1100px] px-3 pb-8 pt-1 sm:px-4 lg:px-6 lg:pt-3">
      <div className="flex items-center">
        <Link
          to={withLane(homePath, lane)}
          className="-ml-2 inline-flex min-h-11 items-center gap-1 rounded-md px-2 text-sm font-medium text-slate-700 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white"
        >
          <ArrowLeft aria-hidden="true" className="h-4 w-4" />
          {es ? 'Todos los cruces' : 'All crossings'}
        </Link>
      </div>

      <header className="mb-3">
        <h1 className="text-[22px] font-extrabold leading-7 tracking-tight text-slate-900 sm:text-3xl sm:leading-9 dark:text-white">
          {crossingSearchHeading(crossing, language)}
        </h1>
        <p className="mt-1 text-[13px] leading-5 text-slate-600 dark:text-slate-300">
          {hoursSummary}
          <span aria-hidden="true"> · </span>
          {es ? 'Hacia EE. UU.' : 'To the U.S.'}
          {cityHref && (
            <>
              <span aria-hidden="true"> · </span>
              <Link to={cityHref} className="font-medium text-emerald-800 underline underline-offset-2 dark:text-emerald-300">
                {es ? `${cityTerm} de ${city.name}` : `${city.name} report`}
              </Link>
            </>
          )}
        </p>
      </header>

      {isSantaTeresa && <SantaTeresaActions slug={canonicalSlug} language={language} />}

      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:gap-8">
        {/* Phones read one column in the order below; from lg up these two
            wrappers become the main column and the side column. */}
        <div className="contents lg:block lg:min-w-0 lg:flex-1 lg:space-y-5">
          <div className="order-1">
            <AnswerCard
              crossing={crossing}
              slug={canonicalSlug}
              language={language}
              lane={lane}
              onLaneChange={changeLane}
              snapshotAt={state.fetchedAt}
              aggregate={aggregate}
              sourceUrl={state.source?.url || 'https://bwt.cbp.gov/'}
            >
              {/* The gated next-hour call sits inside the answer, under the CBP report. */}
              <WaitForecast crossing={crossing} slug={canonicalSlug} language={language} lane={lane} snapshotAt={state.fetchedAt} />
            </AnswerCard>
          </div>

          <div className="order-2">
            <CrossingShare
              key={`${canonicalSlug}:${lane}:${language}`}
              lane={lane}
              crossingBase={crossingBase}
              name={crossing.name}
              slug={canonicalSlug}
              language={language}
              summary={shareSummary}
              planLink={false}
              leading={(
                <button
                  type="button"
                  onClick={toggleSaved}
                  aria-label={saved ? (es ? 'Quitar mi cruce' : 'Remove my crossing') : (es ? 'Guardar como mi cruce' : 'Save as my crossing')}
                  className={saved ? ACTION_TILE : ACTION_TILE_PRIMARY}
                >
                  <Star aria-hidden="true" className={`h-5 w-5 ${saved ? 'fill-amber-400 text-amber-500' : ''}`} />
                  {es ? 'Mi cruce' : 'My crossing'}
                </button>
              )}
              trailing={externalMaps.length > 0 && (
                <button type="button" onClick={() => setMapOpen((open) => !open)} aria-expanded={mapOpen} aria-controls="crossing-map-links" className={ACTION_TILE}>
                  <MapPin aria-hidden="true" className="h-5 w-5" />
                  {es ? 'Mapa' : 'Map'}
                </button>
              )}
              secondary={(
                <button type="button" onClick={() => setEmbedOpen(true)} className={ACTION_TEXT}>
                  <Code aria-hidden="true" className="h-4 w-4" />
                  {es ? 'Insertar en tu sitio' : 'Embed this wait'}
                </button>
              )}
            />
            {mapOpen && (
              <div id="crossing-map-links" className={`bp-panel-enter mt-1 ${PANEL}`}>
                <div className="flex flex-wrap items-center gap-2" role="group" aria-label={es ? 'Abrir en tu app de mapas' : 'Open in your map app'}>
                  {externalMaps.map((app) => (
                    <a key={app.id} href={app.href} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-slate-300 px-3 text-sm font-medium text-slate-900 hover:bg-slate-50 dark:border-slate-600 dark:text-slate-100 dark:hover:bg-slate-800">
                      {app.name}
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  ))}
                </div>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                  {es
                    ? 'Ubicación aproximada de la garita. Verifica el acceso a tu carril en tu app de mapas.'
                    : 'Approximate port location. Confirm your lane approach in your map app.'}
                </p>
                <div className="flex flex-wrap gap-x-5">
                  <Link to={withLane(`${homePath}?display=map&port=${encodeURIComponent(port)}`, lane)} className={ACTION_TEXT}>
                    {es ? 'Ver en el mapa fronterizo' : 'View on the border map'}
                  </Link>
                  <Link to={`${isSpanishRoute ? '/es/atlas/' : '/atlas/'}?corridor=mx&port=${encodeURIComponent(port)}`} className={ACTION_TEXT}>
                    {es ? 'Ver en el Atlas 3D' : 'Explore on 3D Atlas'}
                  </Link>
                </div>
              </div>
            )}
            {favoriteError ? (
              <p className="text-xs text-amber-700 dark:text-amber-300" role="status">
                {es
                  ? 'Tu navegador no pudo guardar este cambio. Permite el almacenamiento del sitio e inténtalo de nuevo.'
                  : 'Your browser could not save this change. Allow site storage and try again.'}
              </p>
            ) : saved && (
              <p className="text-xs text-emerald-800 dark:text-emerald-300" role="status">
                {isMain
                  ? (es ? 'Guardado en este dispositivo. Se abre desde Mi cruce.' : 'Saved on this device. It opens from My crossing.')
                  : (es
                    ? `Guardado en este dispositivo.${mainName ? ` ${mainName} sigue como tu cruce principal.` : ''}`
                    : `Saved on this device.${mainName ? ` ${mainName} is still your main crossing.` : ''}`)}
                {!isMain && (
                  <button type="button" onClick={makeMain} className="ml-2 inline-flex min-h-11 items-center font-semibold underline underline-offset-2">
                    {es ? 'Hacerlo mi cruce principal' : 'Make this my main crossing'}
                  </button>
                )}
              </p>
            )}
            <InstallPrompt language={language} ready={saved} />
          </div>

          {/* Wait alerts: under the actions, above the ad. Empty (alerts unavailable), the element takes no space. */}
          <div id="wait-alerts" className="order-3 empty:hidden">
            <WaitAlert crossing={crossing} slug={canonicalSlug} language={language} lane={lane} displayName={crossingDisplayName(crossing, language)} />
          </div>

          {/* One commercial spot after the answer: the network ad sits here,
              a sponsor card takes its place in the side column instead, and
              the network ad then moves to the end of the page (BottomAdSlot). */}
          {!sponsor && (
            <div className="order-4">
              <AdsterraBanner label={es ? 'Publicidad' : 'Advertisement'} language={language} slot="crossing-native" />
            </div>
          )}

          {/* Live cameras come right after the one commercial spot, ahead of the
              other crossings and the charts: before the 2026-12-01 redesign they sat
              just under the answer, and the owner wants them kept in view
              wherever a crossing has them. Empty (no cameras), the element takes no space. */}
          <div id="cameras" className="order-5 scroll-mt-20 empty:hidden">
            {cameraSourceFor(crossing.port_number) && <Suspense fallback={null}><CrossingCameras key={canonicalSlug} crossing={crossing} language={language} /></Suspense>}
          </div>

          {aggregate && aggregate.by_hour && aggregate.by_hour.length > 0 && (
            <section id="trends" className="order-6 scroll-mt-20">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
                  {es
                    ? `Un ${DAY_FULL.es[selectedDay]} normal en ${shortName}`
                    : `A usual ${DAY_FULL.en[selectedDay]} at ${shortName}`}
                </h2>
                <Link
                  to={`/best-time/${canonicalSlug}/`}
                  className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-emerald-800 hover:underline dark:text-emerald-300"
                >
                  {es ? 'Mejor hora para cruzar' : 'Best time to cross'}
                  <ChevronRight aria-hidden="true" className="h-4 w-4" />
                </Link>
              </div>
              <p className="mb-2 text-xs leading-5 text-slate-600 dark:text-slate-300">
                {es
                  ? `Mediana de espera de auto estándar por hora, últimos 30 días en ${crossing.name}. Día local completo, incluidas horas que ya pasaron; no es un pronóstico para lo que queda de hoy.`
                  : `Median standard-passenger wait by hour, last 30 days at ${crossing.name}. Full local weekday, including hours already passed—not a forecast for the rest of today.`}
              </p>

              <div
                role="tablist"
                aria-label={es ? 'Día de la semana' : 'Day of week'}
                className="mb-3 flex flex-wrap gap-1.5"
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
                          ? 'bg-emerald-800 text-white border-emerald-800'
                          : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800',
                      ].join(' ')}
                    >
                      {DAY_LABELS[language][dIdx]}
                      {isToday && (
                        <span className="ml-1 text-xs">
                          {es ? '·hoy' : '·today'}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              <div className={PANEL}>
                <div className="grid grid-cols-6 gap-1 sm:grid-cols-12">
                  {Array.from({ length: 24 }, (_, h) => {
                    const slot = dayHours.find((x) => x.hour === h);
                    const samples = slot?.samples || 0;
                    const sparse = isSparseCell(slot);
                    const val = sparse ? null : slot.median;
                    const isBest = !sparse && bestForSelected && bestForSelected.hour === h;
                    const isCurrent = isViewingToday && h === currentHour;
                    const tier = tierFor(val);
                    const textColor = sparse ? 'text-slate-600' : tier === 'heavy' ? 'text-white' : 'text-slate-950';

                    // Ring layering: current hour (sky) wins; otherwise lightest.
                    const ringClass = isCurrent
                      ? 'ring-2 ring-offset-1 ring-sky-500 dark:ring-offset-slate-900'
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
                      ? (es ? 'Datos insuficientes' : 'Not enough data')
                      : `${formatHour12(h, language)} · ${es ? 'mediana' : 'median'} ${val} min · n=${samples}${w > 0 ? ` (${span})` : ''}`;

                    return (
                      <div key={h} className="flex flex-col items-center gap-1">
                        <div
                          className={`flex h-10 w-full items-center justify-center rounded ${ringClass}`}
                          style={{ background: WAIT_STATUS[tier].fill }}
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
                              ? 'font-semibold text-sky-700 dark:text-sky-400'
                              : 'text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {formatHourCompact(h)}
                        </span>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-3 space-y-1 text-[13px] leading-5 text-slate-800 dark:text-slate-100">
                  {isViewingToday && nowSlot && !isSparseCell(nowSlot) && (
                    <p>
                      {es
                        ? `Ahora, ${formatHour12(currentHour, 'es')}: normalmente ${nowSlot.median} min`
                        : `Now, ${formatHour12(currentHour, 'en')}: usually ${nowSlot.median} min`}
                    </p>
                  )}
                  {bestForSelected && (
                    <p className="font-medium text-emerald-800 dark:text-emerald-300">
                      {es
                        ? `Hora histórica más ligera (${DAY_LABELS.es[selectedDay]}): ${formatHour12(bestForSelected.hour, 'es')} (mediana ${bestForSelected.median} min)`
                        : `Historical lightest hour (${DAY_LABELS.en[selectedDay]}): ${formatHour12(bestForSelected.hour, 'en')} (median ${bestForSelected.median} min)`}
                    </p>
                  )}
                </div>

                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                  {['good', 'moderate', 'heavy'].map((key) => (
                    <span key={key} className="inline-flex items-center gap-1.5">
                      <span className="inline-block h-3 w-3 rounded" style={{ background: WAIT_STATUS[key].fill }} />
                      {WAIT_STATUS[key][es ? 'es' : 'en']} ({WAIT_STATUS[key].range[es ? 'es' : 'en']})
                    </span>
                  ))}
                  <span className="inline-flex items-center gap-1.5">
                    <span className="inline-block h-3 w-3 rounded bg-slate-200 dark:bg-slate-700" />
                    {es ? 'Datos insuficientes' : 'Not enough data'}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="inline-block h-3 w-3 rounded ring-2 ring-sky-500" />
                    {es ? 'Ahora' : 'Now'}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="inline-block h-3 w-3 rounded ring-2 ring-slate-900 dark:ring-white" />
                    {es ? 'Más ligero' : 'Lightest'}
                  </span>
                </div>
              </div>
            </section>
          )}

          <div className="order-8 empty:hidden">
            <HistoricalPattern feed={anomalies} slug={canonicalSlug} crossing={crossing} language={language} />
          </div>

          {laneRows.length > 0 && (
            <section className="order-9">
              <SectionTitle
                sub={es
                  ? `Demora por carril y número de carriles abiertos en ${crossing.name}, según CBP. La hora del reporte puede diferir de la hora de consulta. Solo hacia EE.UU.`
                  : `Per-lane delay and number of lanes open at ${crossing.name}, as reported by CBP. Report times may differ from the data fetch time. Northbound only.`}
              >
                {es ? 'Últimos reportes por carril' : 'Latest lane reports'}
              </SectionTitle>
              <div className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-1.5 divide-y divide-slate-200">
                {laneRows.map((r) => (
                  <LaneRow key={r.key} icon={r.icon} label={r.label} data={r.data} language={language} />
                ))}
              </div>
            </section>
          )}

          {recentEntries.length > 0 && (
            <section className="order-11">
              <SectionTitle
                sub={es
                  ? `De noticias públicas y fuentes gubernamentales, publicadas en los últimos ${RECENT_TIMELINE_DAYS} días. ${recentEntries.length} entrada${recentEntries.length === 1 ? '' : 's'}.`
                  : `From public news and government feeds, published within the past ${RECENT_TIMELINE_DAYS} days. ${recentEntries.length} item${recentEntries.length === 1 ? '' : 's'}.`}
              >
                {es ? 'Reciente en este cruce' : 'Recent at this crossing'}
              </SectionTitle>
              <div className={`${PANEL} divide-y divide-slate-100 dark:divide-slate-800`}>
                {recentEntries.map((e) => (
                  <article key={e.id || e.url} className="py-2.5 first:pt-0 last:pb-0">
                    <div className="mb-0.5 flex items-baseline justify-between gap-3">
                      <span className="text-[11px] font-semibold uppercase tracking-wide text-emerald-800 dark:text-emerald-300">
                        {e.source_name}
                      </span>
                      {e.published_at && (
                        <span className="text-xs tabular-nums text-slate-600 dark:text-slate-300">
                          {new Date(e.published_at).toLocaleDateString(
                            es ? 'es-MX' : 'en-US',
                            { year: 'numeric', month: 'short', day: 'numeric' },
                          )}
                        </span>
                      )}
                    </div>
                    <h3 className="text-sm font-medium leading-snug text-slate-900 dark:text-white">
                      <a href={e.url} target="_blank" rel="noopener noreferrer" className="hover:underline">
                        {e.title}
                      </a>
                    </h3>
                    {e.summary && (
                      <p className="mt-0.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                        {e.summary}
                      </p>
                    )}
                  </article>
                ))}
              </div>
            </section>
          )}

          <section className="order-12">
            <SectionTitle>{es ? `Preguntas sobre ${shortName}` : `Questions about ${shortName}`}</SectionTitle>
            <div className={`${PANEL} divide-y divide-slate-100 py-0 dark:divide-slate-800`}>
              {faqs.map((f, i) => (
                <details key={i} className="group">
                  <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 py-2 text-[15px] font-semibold text-slate-900 dark:text-white [&::-webkit-details-marker]:hidden">
                    <h3 className="text-[15px] font-semibold">{f.q}</h3>
                    <ChevronRight aria-hidden="true" className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-open:rotate-90" />
                  </summary>
                  <p className="pb-3 text-sm leading-6 text-slate-700 dark:text-slate-200">{f.a}</p>
                </details>
              ))}
            </div>
          </section>

          <section className="order-13">
            <SectionTitle
              sub={es
                ? 'Para grupos de WhatsApp, historias o tu propio sitio.'
                : 'For WhatsApp groups, stories or your own site.'}
            >
              {es ? 'Comparte esta espera' : 'Share this wait'}
            </SectionTitle>
            <div className={PANEL}>
              <PlanLink
                to={es ? '/es/widget/' : '/widget/'}
                title={es ? 'Widget gratis para tu sitio' : 'Free widget for your site'}
                sub={es ? 'Muestra esta espera en cualquier página. Sin anuncios.' : 'Show this wait on any page. No ads.'}
              />
            </div>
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
            <p className="mt-4 text-xs leading-5 text-slate-600 dark:text-slate-300">
              {es
                ? `Los tiempos de espera hacia EE.UU. en ${crossing.name} se obtienen de U.S. Customs and Border Protection con regularidad. Las estimaciones hacia México están pausadas.`
                : `Northbound wait times at ${crossing.name} are pulled from U.S. Customs and Border Protection on a regular schedule. Southbound estimates are currently paused.`}
            </p>
            <footer className="mt-2 border-t border-slate-200 pt-3 text-xs text-slate-600 dark:border-slate-700 dark:text-slate-300">
              {es ? 'Fuente: ' : 'Source: '}
              <a href={state.source?.url || 'https://bwt.cbp.gov/'} className="underline" target="_blank" rel="noopener noreferrer">
                {state.source?.name || 'U.S. Customs and Border Protection'}
              </a>
            </footer>
          </section>

          {/* Second ad position, at the very end. With a sponsor it carries the
              network ad; without one it is empty until src/lib/adSlots.js names a placement. */}
          <div className="order-14 empty:hidden">
            <BottomAdSlot language={language} sponsored={Boolean(sponsor)} />
          </div>
        </div>

        <div className="contents lg:block lg:w-[340px] lg:shrink-0 lg:space-y-5">
          {sponsor && (
            <div className="order-4 [&>aside]:my-0">
              <SponsoredCard sponsor={sponsor} placement={`crossing-${canonicalSlug}`} language={language} />
            </div>
          )}

          {neighbors.length > 0 && (
            <section className="order-5">
              <SectionTitle>
                {city
                  ? (es ? `${city.term.startsWith('garita') ? 'Otras' : 'Otros'} ${city.term} de ${city.name} ahora` : `Other ${city.name} crossings now`)
                  : (es ? 'Cruces cercanos ahora' : 'Nearby crossings now')}
              </SectionTitle>
              <div className={`${PANEL} py-1`}>
                {neighbors.map((neighbor) => (
                  <NeighborRow key={neighbor.slug} neighbor={neighbor} lane={lane} language={language} crossingBase={crossingBase} />
                ))}
              </div>
              {comparePairs.length > 0 && (
                <p className="mt-1 flex flex-wrap gap-x-4 text-sm">
                  {comparePairs.map(({ otherSlug, path }) => {
                    const other = state.crossings.find((c) => portToSlug[c.port_number] === otherSlug);
                    if (!other) return null;
                    return (
                      <Link
                        key={path}
                        to={path}
                        onClick={() => track('compare-open', { slug: canonicalSlug, source: 'crossing-neighbors' })}
                        className="inline-flex min-h-11 items-center gap-1 font-semibold text-emerald-800 hover:underline dark:text-emerald-300"
                      >
                        {es ? `Compara con ${other.name}` : `Compare with ${other.name}`}
                        <ChevronRight aria-hidden="true" className="h-4 w-4" />
                      </Link>
                    );
                  })}
                </p>
              )}
              <p className="text-xs leading-5 text-slate-600 dark:text-slate-300">
                {es
                  ? `${laneLabel(lane, 'es')}, según CBP. No es el tiempo total del viaje.`
                  : `${laneLabel(lane, 'en')}, as reported by CBP. Not total trip time.`}
              </p>
            </section>
          )}

          <section className="order-10">
            <SectionTitle>{es ? 'Planea alrededor de la espera' : 'Plan around the wait'}</SectionTitle>
            <div className={`${PANEL} py-1`}>
              {cityHref && (
                <PlanLink
                  to={cityHref}
                  title={es ? `${cityTerm} de ${city.name} hoy` : `${city.name} border report`}
                  sub={es ? 'Todos los cruces, cada carril' : 'Every crossing, every lane'}
                />
              )}
              {hasPedestrianLane(crossing) && !isSantaTeresa && (
                <PlanLink
                  to={`/walk-or-drive/${canonicalSlug}/`}
                  title={es ? '¿A pie o en auto?' : 'Walk or drive?'}
                  sub={es ? 'La fila de autos frente a la fila a pie' : 'Car line against the line on foot'}
                />
              )}
              {sponsorCity?.medicalGuide && (
                <PlanLink
                  to={`/blog/${sponsorCity.medicalGuide[es ? 'es' : 'en']}/`}
                  onClick={guideClick(sponsorCity.medicalGuide[es ? 'es' : 'en'], 'crossing-plan')}
                  title={es ? `Dentista, farmacia o médico en ${sponsorCity.name}` : `Dentist, pharmacy or doctor in ${sponsorCity.name}`}
                  sub={es ? 'Guía de cruce' : 'Crossing guide'}
                />
              )}
              {SOUTHBOUND_GUIDE[String(port)] && (
                <PlanLink
                  to={`/blog/${SOUTHBOUND_GUIDE[String(port)][es ? 'es' : 'en']}/`}
                  onClick={guideClick(SOUTHBOUND_GUIDE[String(port)][es ? 'es' : 'en'], 'crossing-plan')}
                  title={es ? 'Fila para salir a México' : 'Southbound line into Mexico'}
                  sub={es ? 'Cámaras de la ciudad y la última vuelta' : "The city's cameras and the last U-turn"}
                />
              )}
              <PlanLink
                to={`/blog/${RX_GUIDE[es ? 'es' : 'en']}/`}
                onClick={guideClick(RX_GUIDE[es ? 'es' : 'en'], 'crossing-plan')}
                title={es ? 'Traer medicamentos de regreso' : 'Bringing medication back'}
                sub={es ? 'Lo que permite CBP, con fuentes' : 'What CBP allows, with sources'}
              />
              {tripCity?.tripGuides?.us && (
                <PlanLink
                  to={`/blog/${tripCity.tripGuides.us[es ? 'es' : 'en']}/`}
                  onClick={guideClick(tripCity.tripGuides.us[es ? 'es' : 'en'], 'crossing-plan')}
                  title={es ? `Paseos de un día desde ${tripCity.from.es}` : `Day trips from ${tripCity.from.en}`}
                  sub={es ? 'A menos de dos horas del cruce' : 'Within two hours of the crossing'}
                />
              )}
              {tripCity?.tripGuides?.mx && (
                <PlanLink
                  to={`/blog/${tripCity.tripGuides.mx[es ? 'es' : 'en']}/`}
                  onClick={guideClick(tripCity.tripGuides.mx[es ? 'es' : 'en'], 'crossing-plan')}
                  title={es
                    ? `Paseos de un día desde ${tripCity.tripGuides.mx.place ? tripCity.tripGuides.mx.place.es : tripCity.name}`
                    : `Day trips from ${tripCity.tripGuides.mx.place ? tripCity.tripGuides.mx.place.en : tripCity.name}`}
                  sub={es ? 'Empieza con la alerta de viaje de EE. UU.' : 'Opens with the U.S. travel advisory'}
                />
              )}
            </div>
          </section>
        </div>
      </div>

      {embedOpen && (
        <Suspense fallback={null}>
          <EmbedSnippetModal
            open={embedOpen}
            onOpenChange={setEmbedOpen}
            slug={canonicalSlug}
            label={crossing.name}
            language={language}
          />
        </Suspense>
      )}
    </div>
  );
}
