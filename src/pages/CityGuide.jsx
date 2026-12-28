import React, { Suspense, useEffect, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { ArrowLeft, Plus } from 'lucide-react';
import { updatePageMeta, resetPageMeta } from '@/lib/seo';
import { track } from '@/lib/analytics';
import { bridgeCameraGuide } from '@/lib/cityShortcuts';
import { subscribeToBorderData } from '@/lib/liveDataSubscription';
import { FRESHNESS, fetchLabel, freshnessOf, reportTimeLabel } from '@/lib/trustState';
import SponsoredCard from '@/components/sponsors/SponsoredCard';
import { cityGuideLinks } from '@/lib/crossingGuides';
import TripGuideLinks from '@/components/TripGuideLinks';
import { GOOGLE_ADS_ENABLED } from '@/lib/googleAds';
// One Google spot at the bottom of a city page that shows no local business card.
const GoogleAdBanner = GOOGLE_ADS_ENABLED ? React.lazy(() => import('@/components/ads/GoogleAdBanner')) : null;
import { CATEGORIES, LISTING_PRICE_USD, checkoutFor, sponsorFor } from '@/lib/sponsors';
import {
  REPORT_CITIES, cityBestHours, cityReportMeta, cityReportRows, cityTypicalNow, formatHourLabel, reportCityById, reportDateLabel,
  shortestStandard, shortestSummary, weekdayPlural,
} from '@/lib/cityReports';

// One page per border city. The answer comes first: what CBP reports right now
// for every crossing from that city, by lane. Sponsor cities then list local
// businesses by category, with one labeled listing per category.

export function cityMeta(city, es) {
  const { title, desc } = cityReportMeta(city, es ? 'es' : 'en');
  return { title, desc };
}

function checkoutHref(slot) {
  const u = new URL(checkoutFor(slot));
  u.searchParams.set('client_reference_id', slot);
  return u.toString();
}

export default function CityGuide({ lang = 'en' }) {
  const { city: cityId } = useParams();
  const city = reportCityById(cityId);
  const es = lang === 'es';
  const l = es ? 'es' : 'en';
  const [feed, setFeed] = useState({ crossings: [], fetchedAt: null, loading: true });
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!city) return undefined;
    const { title, desc } = cityMeta(city, es);
    const canonical = `https://borderpulse.com/${es ? 'ciudad' : 'city'}/${city.id}/`;
    updatePageMeta({ title, description: desc, ogTitle: title, ogDescription: desc, ogUrl: canonical, canonical, lang: l });
    return () => resetPageMeta();
  }, [city, es, l]);

  useEffect(() => subscribeToBorderData(data => {
    setFeed({ crossings: data.crossings || [], fetchedAt: data.timestamp || null, loading: false });
  }), []);

  // 30-day hourly medians per crossing, for the historical lightest hour.
  const [aggregates, setAggregates] = useState({});
  useEffect(() => {
    if (!city) return undefined;
    let alive = true;
    Promise.all(city.crossings.map(([slug]) => fetch(`/data/aggregates/${slug}.json`)
      .then(r => (r.ok ? r.json() : null))
      .catch(() => null)
      .then(doc => [slug, doc])))
      .then(entries => { if (alive) setAggregates(Object.fromEntries(entries)); });
    return () => { alive = false; };
  }, [city]);

  // A page left open crosses into stale on its own.
  useEffect(() => {
    const tick = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(tick);
  }, []);

  if (!city) return <Navigate to="/" replace />;

  const meta = cityReportMeta(city, l);
  const cameras = bridgeCameraGuide(city.id, l);
  const cityGuides = cityGuideLinks(city, l);
  const rows = cityReportRows(city, feed.crossings, l);
  const { state, age } = freshnessOf(feed.fetchedAt, now);
  const stale = state === FRESHNESS.STALE || state === FRESHNESS.UNKNOWN;
  const shortest = stale ? null : shortestStandard(rows);
  const dated = reportDateLabel(feed.fetchedAt, city, l);
  const base = es ? 'cruce' : 'crossing';
  const best = cityBestHours(city, feed.crossings, aggregates, new Date(now), l);
  const typicalNow = cityTypicalNow(city, aggregates, new Date(now));
  const summary = shortest ? shortestSummary(rows, shortest, l) : null;
  const hasBest = best.rows.some(row => row.hour != null);

  const section = 'rounded-xl border border-slate-200 bg-white/80 p-4 dark:border-gray-700 dark:bg-gray-900/50 sm:p-5';
  const listings = city.listings ? CATEGORIES.map(cat => ({ cat, slot: `${city.id}-${cat.id}`, sponsor: sponsorFor(city.id, cat.id) })) : [];
  const liveSponsors = listings.filter(item => item.sponsor);
  const reserved = listings.filter(item => !item.sponsor && !checkoutFor(item.slot));
  const openSpots = listings.filter(item => !item.sponsor && checkoutFor(item.slot));
  const others = REPORT_CITIES.filter(c => c.id !== city.id);

  return (
    <div className="mx-auto max-w-[900px] p-4 sm:p-6">
      <div className="mb-5 flex flex-wrap gap-x-2">
        <Link to={es ? '/es/' : '/'} className="-ml-2 inline-flex min-h-11 items-center gap-1 rounded-md px-3 text-sm font-medium hover:bg-slate-100 dark:hover:bg-gray-800">
          <ArrowLeft className="h-3.5 w-3.5" />{es ? 'Todos los cruces' : 'All crossings'}
        </Link>
        <Link to={es ? '/ciudades/' : '/cities/'} className="inline-flex min-h-11 items-center rounded-md px-3 text-sm font-medium hover:bg-slate-100 dark:hover:bg-gray-800">
          {es ? 'Todas las ciudades' : 'All cities'}
        </Link>
      </div>

      <header className="mb-6">
        <h1 className="text-2xl font-bold text-slate-950 dark:text-white sm:text-3xl">{meta.h1}</h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{meta.intro}</p>
        {cameras && (
          <Link to={cameras.href} className="inline-flex min-h-11 items-center text-sm text-emerald-700 underline dark:text-emerald-400">
            {cameras.label}
          </Link>
        )}
        {city.medicalGuide && (
          <p className="mt-2 text-sm">
            <Link to={`/blog/${city.medicalGuide[es ? 'es' : 'en']}/`} className="inline-flex min-h-11 items-center text-emerald-700 underline dark:text-emerald-400">
              {es ? `Guía para ir al dentista, la farmacia o el médico en ${city.name}` : `Guide to a dentist, pharmacy or doctor visit in ${city.name}`}
            </Link>
          </p>
        )}
      </header>

      <div className="space-y-4">
        <section className={section} aria-labelledby="crossings" data-testid="city-report">
          <h2 id="crossings" className="font-semibold text-slate-900 dark:text-white">
            {es ? 'Espera reportada ahora' : 'Reported waits now'}
          </h2>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400" data-testid="city-report-fetched">
            {feed.loading
              ? (es ? 'Cargando el reporte de CBP…' : 'Loading the CBP report…')
              : <>{dated ? `${es ? 'Consulta a CBP' : 'CBP feed checked'}: ${dated}. ` : ''}{fetchLabel(state, age, l)}.</>}
          </p>
          {!feed.loading && stale && (
            <p role="status" className="mt-2 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-200">
              {es
                ? 'Esta consulta ya no es reciente. Las cifras pueden no reflejar la fila actual.'
                : 'This snapshot is no longer recent. The numbers may not reflect the current line.'}
            </p>
          )}

          {/* Nothing below the heading is drawn until the feed has answered: cards that grow from
              one line to a full report pushed the page down while it was being read (0.18 layout shift). */}
          {!feed.loading && (<>
          {summary && (
            <p className="mt-2 text-sm font-medium text-slate-900 dark:text-white" data-testid="city-report-summary">{summary}</p>
          )}
          <ul className="mt-3 grid gap-3 sm:grid-cols-2">
            {rows.map(row => (
              <li key={row.slug} className={`rounded-lg border border-slate-200 bg-white p-3 dark:border-gray-700 dark:bg-gray-900 ${stale ? 'opacity-70' : ''}`}>
                <Link
                  to={`/${base}/${row.slug}/`}
                  onClick={() => track('city-to-waits', { city: city.id, crossing: row.slug })}
                  className="flex min-h-11 items-center justify-between gap-2 text-sm font-semibold text-slate-900 hover:underline dark:text-white"
                >
                  <span>{row.label}</span><ArrowLeft aria-hidden="true" className="h-4 w-4 shrink-0 rotate-180" />
                </Link>
                {shortest === row.slug && (
                  <p className="mb-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                    {es ? 'Menor espera reportada en autos, fila normal' : 'Shortest reported standard car wait'}
                  </p>
                )}
                {row.cameras && (
                  <Link
                    to={`/${base}/${row.slug}/#cameras`}
                    onClick={() => track('city-to-cameras', { city: city.id, crossing: row.slug })}
                    className="mb-1 inline-flex min-h-11 items-center text-xs font-medium text-emerald-700 underline dark:text-emerald-400"
                  >
                    {es ? `Ver cámaras de ${row.label}` : `See ${row.label} cameras`}
                  </Link>
                )}
                {row.closed ? (
                  <p className="text-sm text-slate-700 dark:text-slate-300">{es ? 'CBP lo reporta cerrado en esta consulta.' : 'CBP reports it closed in this snapshot.'}</p>
                ) : row.lanes.length === 0 ? (
                  <div className="space-y-1 text-sm text-slate-700 dark:text-slate-300">
                    <p>{es ? 'Sin espera reportada por CBP en esta consulta.' : 'No wait reported by CBP in this snapshot.'}</p>
                    {row.hours && (
                      <p className="text-xs text-slate-600 dark:text-slate-400">
                        {es ? `Horario publicado: ${row.hours}` : `Posted hours: ${row.hours}`}
                      </p>
                    )}
                    {typicalNow[row.slug] && (
                      <p className="text-xs text-slate-600 dark:text-slate-400">
                        {es
                          ? `Típico a las ${formatHourLabel(typicalNow[row.slug].hour, 'es')}: ${typicalNow[row.slug].median} min (mediana de 30 días en auto normal, no es en vivo).`
                          : `Typical around ${formatHourLabel(typicalNow[row.slug].hour, 'en')}: ${typicalNow[row.slug].median} min (30-day standard car median, not live).`}
                      </p>
                    )}
                  </div>
                ) : (
                  <dl className="divide-y divide-slate-100 text-sm dark:divide-gray-800">
                    {row.lanes.map(lane => (
                      <div key={lane.key} className="py-1.5" data-testid="city-lane">
                        <div className="flex items-baseline justify-between gap-2">
                          <dt className="text-slate-700 dark:text-slate-300">{lane[l]}</dt>
                          <dd className="whitespace-nowrap font-semibold tabular-nums text-slate-950 dark:text-white">
                            {lane.wait} min
                            {lane.lanesOpen != null && (
                              <span className="font-normal text-slate-600 dark:text-slate-400"> · {lane.lanesOpen} {es ? 'abiertas' : 'open'}</span>
                            )}
                          </dd>
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-400">{reportTimeLabel(lane.updateTime, l)}</p>
                      </div>
                    ))}
                  </dl>
                )}
              </li>
            ))}
          </ul>

          <p className="mt-3 text-xs text-slate-600 dark:text-slate-400">
            {es
              ? 'Son los reportes de CBP hacia Estados Unidos, no una medición propia. Considera tu carril, el manejo extra y tu destino: estas cifras no comparan el tiempo total del viaje. '
              : 'These are CBP reports for entering the U.S., not our own measurement. Consider your lane, extra driving and destination: these numbers do not compare total trip time. '}
            <Link to={es ? '/metodologia/' : '/methodology/'} className="underline">{es ? 'Metodología' : 'Methodology'}</Link>
          </p>
          {hasBest && (
            <div className="mt-4 border-t border-slate-200 pt-3 dark:border-gray-700" data-testid="city-best-hours">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                {es
                  ? `Hora con menos fila los ${weekdayPlural(best.day, l)}, últimos 30 días`
                  : `Lightest hour on ${weekdayPlural(best.day, l)}, last 30 days`}
              </h3>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                {es
                  ? 'Autos, fila normal. La menor mediana de espera del día local completo en los últimos 30 días de reportes de CBP. Es histórica: esa hora puede haber pasado y no es un pronóstico.'
                  : 'Standard car lanes. The lowest median wait for the whole local day in the last 30 days of CBP reports. It is historical: the hour may already have passed, and it is not a forecast.'}
              </p>
              <dl className="mt-2 divide-y divide-slate-100 text-sm dark:divide-gray-800">
                {best.rows.map(row => (
                  <div key={row.slug} className="flex items-baseline justify-between gap-2 py-1.5">
                    <dt className="text-slate-700 dark:text-slate-300">{row.label}</dt>
                    <dd className="whitespace-nowrap tabular-nums text-slate-950 dark:text-white">
                      {row.hour == null
                        ? <span className="text-slate-600 dark:text-slate-400">{es ? 'Sin datos suficientes' : 'Not enough data'}</span>
                        : <>{formatHourLabel(row.hour, l)} <span className="text-slate-600 dark:text-slate-400">({es ? 'mediana' : 'median'} {row.median} min)</span></>}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
          <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
            {city.crossings.map(([slug, label]) => (
              <Link key={slug} to={`/best-time/${slug}/`} className="inline-flex min-h-11 items-center underline">
                {es ? `Espera típica por hora: ${label}` : `Typical wait by hour: ${label}`}
              </Link>
            ))}
          </p>
          </>)}
        </section>

        {!feed.loading && (<>
        {city.listings && (
          <section aria-labelledby="local-businesses" className="space-y-3">
            <h2 id="local-businesses" className="pt-2 text-lg font-semibold text-slate-900 dark:text-white">
              {es ? `Negocios locales en ${city.name}` : `Local businesses in ${city.name}`}
            </h2>
            {liveSponsors.map(({ cat, slot, sponsor }) => (
              <div key={cat.id}>
                <h3 className="font-semibold text-slate-900 dark:text-white">{cat[l]}</h3>
                <SponsoredCard sponsor={sponsor} placement={`city-${slot}`} language={l} />
              </div>
            ))}
            {reserved.length > 0 && (
              <p className="rounded-md border border-slate-200 px-3 py-3 text-sm text-slate-600 dark:border-gray-800 dark:text-slate-400">
                {es ? 'Espacio reservado, anuncio en revisión: ' : 'Spot reserved, listing in review: '}
                {reserved.map(item => item.cat[l]).join(', ')}.
              </p>
            )}
            {openSpots.length > 0 && (
              <div className={section} data-testid="open-spots">
                <p className="text-sm text-slate-800 dark:text-slate-200">
                  {es
                    ? `Un negocio por categoría, ${LISTING_PRICE_USD} USD al mes. Estas categorías están libres en ${city.name}:`
                    : `One business per category, $${LISTING_PRICE_USD} USD a month. These categories are open in ${city.name}:`}
                </p>
                <ul className="mt-2 flex flex-wrap gap-2">
                  {openSpots.map(({ cat, slot }) => (
                    <li key={cat.id}>
                      <a
                        href={checkoutHref(slot)}
                        onClick={() => track('sponsor-checkout', { slot, placement: 'city' })}
                        aria-label={es ? `Espacio libre: ${cat.es} en ${city.name}. Anúnciate aquí.` : `Open spot: ${cat.en} in ${city.name}. Get listed here.`}
                        className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-dashed border-slate-400 px-3 text-sm font-medium text-slate-800 hover:bg-slate-50 dark:border-gray-600 dark:text-slate-200 dark:hover:bg-gray-800"
                      >
                        <Plus aria-hidden="true" className="h-4 w-4 shrink-0" />
                        {cat[l]}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        )}

        {city.listings && (
          <p className="text-xs text-slate-600 dark:text-slate-400">
            {es
              ? 'Los negocios en esta página son anuncios patrocinados. BorderPulse no califica ni recomienda negocios. '
              : 'Businesses on this page are sponsored listings. BorderPulse does not rate or recommend businesses. '}
            <Link to={es ? '/anunciate/' : '/feature-your-business/'} className="underline">{es ? 'Cómo funciona' : 'How it works'}</Link>
          </p>
        )}

        {cityGuides.length > 0 && (
          <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
            {cityGuides.map(link => (
              <Link key={link.to} to={link.to} onClick={() => track('guide-open', { slug: link.guide, source: 'city-guides' })} className="inline-flex min-h-11 items-center text-emerald-700 underline dark:text-emerald-400">
                {link.title}
              </Link>
            ))}
          </p>
        )}
        <TripGuideLinks city={city} lang={l} />

        <nav aria-label={es ? 'Otras ciudades' : 'Other cities'} className="flex flex-wrap gap-x-3 gap-y-1 text-sm">
          {others.map(c => (
            <Link key={c.id} to={`/${es ? 'ciudad' : 'city'}/${c.id}/`} className="inline-flex min-h-11 items-center underline">{c.name}</Link>
          ))}
        </nav>
        {GoogleAdBanner && liveSponsors.length === 0 && (
          <Suspense fallback={null}><GoogleAdBanner language={l} /></Suspense>
        )}
        </>)}
      </div>
    </div>
  );
}
