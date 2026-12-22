import React, { useEffect, useMemo, useState } from 'react';
import { useParams, Link, Navigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Car, User, Clock } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { subscribeToBorderData } from '@/lib/liveDataSubscription';
import { buildSlugMap } from '@/lib/slugs';
import { updatePageMeta, resetPageMeta } from '@/lib/seo';
import { walkOrDriveDescription, walkOrDriveTitle } from '@/lib/detailTitles';
import { usePersistentLanguage } from '@/lib/useLanguage';
import { availableLaneWait } from '@/lib/crossingAvailability';
import { fetchLabel, reportTimeLabel } from '@/lib/trustState';
import { walkDriveFreshness } from '@/lib/walkDriveFreshness';
import { getPortStatus } from '@/components/utils/crossingMeta';
import PortSponsor from '@/components/sponsors/PortSponsor';

// Travel outside the queue is an estimate, separate from CBP's wait.
const DEFAULT_EXTRA_MIN = 20;

// Threshold (minutes) below which we say "it's a wash" instead of
// recommending a switch. Below this gap, parking inconvenience usually
// dominates the wait-time savings.
const RECOMMEND_GAP_MIN = 15;

function PanelCard({ icon: Icon, title, wait, sub, reportTime, lang, recommendedLabel }) {
  return (
    <Card className={`h-full ${recommendedLabel ? 'border-emerald-400 dark:border-emerald-700 ring-1 ring-emerald-400 dark:ring-emerald-700' : ''}`}>
      <CardContent className="p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-2">
            <Icon className="w-4 h-4 text-slate-600 dark:text-slate-400" />
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">{title}</h2>
          </div>
          {recommendedLabel && (
            <span className="inline-flex items-center rounded-full bg-emerald-100 dark:bg-emerald-950 px-2 py-0.5 text-[10px] font-semibold text-emerald-800 dark:text-emerald-300">
              {recommendedLabel}
            </span>
          )}
        </div>
        <div className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
          {wait == null ? '—' : `${wait} min`}
        </div>
        <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{sub}</p>
        <p className="mt-1 break-words text-xs text-slate-500 dark:text-slate-400">{reportTimeLabel(reportTime, lang)}</p>
      </CardContent>
    </Card>
  );
}

export default function WalkOrDrive() {
  const { slug } = useParams();
  const language = usePersistentLanguage();
  const [state, setState] = useState({ crossings: [], fetchedAt: null, isLoading: true });

  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(timer);
  }, []);

  const freshness = walkDriveFreshness(state.fetchedAt, now);
  const usableSnapshot = freshness.usable;
  const retrievalLabel = fetchLabel(freshness.state, freshness.age, language);

  useEffect(() => {
    return subscribeToBorderData(data => {
      setState({ crossings: data.crossings || [], fetchedAt: data.timestamp, isLoading: false });
      setNow(Date.now());
    });
  }, []);

  const { crossing, canonicalSlug } = useMemo(() => {
    if (!state.crossings.length || !slug) return { crossing: null, canonicalSlug: null };
    const { slugToPort, portToSlug } = buildSlugMap(state.crossings);
    const port = slugToPort[slug];
    const c = port ? state.crossings.find((x) => x.port_number === port) : null;
    return { crossing: c, canonicalSlug: c ? portToSlug[c.port_number] : null };
  }, [state.crossings, slug]);

  const sanYsidro = canonicalSlug === 'san-ysidro';
  const [extra, setExtra] = useState(DEFAULT_EXTRA_MIN);
  const [includeReady, setIncludeReady] = useState(false);
  const extraMinutes = sanYsidro ? extra : DEFAULT_EXTRA_MIN;
  const allowReady = !sanYsidro || includeReady;
  const veh = availableLaneWait(crossing, 'passenger_standard');
  const vehReady = availableLaneWait(crossing, 'passenger_ready');
  const vehSentri = availableLaneWait(crossing, 'passenger_sentri');
  const ped = availableLaneWait(crossing, 'pedestrian_standard');
  const pedReady = availableLaneWait(crossing, 'pedestrian_ready');

  // Best foot wait considering Ready Lane availability for pedestrians.
  const bestFootWait = useMemo(() => {
    const candidates = [];
    if (typeof ped === 'number') candidates.push({ via: 'standard', minutes: ped });
    if (allowReady && typeof pedReady === 'number') candidates.push({ via: 'ready', minutes: pedReady });
    if (!candidates.length) return null;
    return candidates.reduce((acc, c) => (c.minutes < acc.minutes ? c : acc));
  }, [ped, pedReady, allowReady]);

  // Compare the standard car lane with the selected pedestrian options
  // against best foot option PLUS the foot overhead. Walking only wins if the
  // adjusted foot total still beats the vehicle by more than the threshold.
  const recommendation = useMemo(() => {
    if (!usableSnapshot || veh == null || bestFootWait == null) return null;
    const footTotal = bestFootWait.minutes + extraMinutes;
    const gap = veh - footTotal;
    if (gap >= RECOMMEND_GAP_MIN) {
      return {
        verdict: 'walk',
        savings: gap,
        footTotal,
        via: bestFootWait.via,
      };
    }
    if (gap <= -RECOMMEND_GAP_MIN) {
      return {
        verdict: 'drive',
        savings: -gap,
        footTotal,
        via: bestFootWait.via,
      };
    }
    return { verdict: 'wash', gap, footTotal, via: bestFootWait.via };
  }, [veh, bestFootWait, usableSnapshot, extraMinutes]);

  useEffect(() => {
    if (!crossing || !canonicalSlug) return;
    const title = walkOrDriveTitle(crossing.name, language === 'en' ? 'en' : 'es');
    const desc = walkOrDriveDescription(crossing.name, language);
    const url = `https://borderpulse.com/walk-or-drive/${canonicalSlug}/`;
    updatePageMeta({ title, description: desc, ogTitle: title, ogDescription: desc, ogUrl: url, canonical: url, ogImage: `https://borderpulse.com/og/${canonicalSlug}.png` });
    return () => resetPageMeta();
  }, [crossing, canonicalSlug, language]);

  if (state.isLoading) {
    return <div className="p-6 text-sm text-slate-500">Loading…</div>;
  }
  if (!crossing) return <Navigate to="/" replace />;

  // A closure takes precedence over old lane reports retained by CBP.
  const closed = getPortStatus(crossing) === 'closed';
  if (closed || (ped == null && pedReady == null)) {
    return (
      <div className="p-3 sm:p-4 lg:p-6 max-w-[1100px] mx-auto">
        <div className="mb-3">
          <Link to="/" className="inline-flex items-center gap-1 text-xs text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white">
            <ArrowLeft className="w-3.5 h-3.5" />
            {language === 'en' ? 'All crossings' : 'Todos los cruces'}
          </Link>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-3">
          {closed
            ? (language === 'en' ? `${crossing.name}: ${usableSnapshot ? 'closed now' : 'reported closed'}` : `${crossing.name}: ${usableSnapshot ? 'cerrado ahora' : 'reportado cerrado'}`)
            : (language === 'en' ? `${crossing.name}: no current pedestrian wait reported` : `${crossing.name}: sin espera peatonal actual reportada`)}
        </h1>
        <p className="text-sm text-slate-700 dark:text-slate-300 mb-4">
          {closed
            ? (language === 'en'
              ? 'CBP marks this crossing closed. Previous lane reports are not current travel options. Check the crossing status before leaving.'
              : 'CBP marca este cruce como cerrado. Los reportes anteriores de carriles no son opciones actuales para cruzar. Verifica el estado del cruce antes de salir.')
            : (language === 'en'
              ? `CBP has no current pedestrian wait report for ${crossing.name}, so a walk-vs-drive recommendation is unavailable. A missing report does not mean zero wait or prove that there is no pedestrian lane.`
              : `CBP no tiene un reporte actual de espera peatonal para ${crossing.name}, así que no hay recomendación entre caminar o manejar. La falta de un reporte no significa espera cero ni demuestra que no haya carril peatonal.`)}
        </p>
        <p className="mb-4 text-xs text-slate-500 dark:text-slate-400" data-testid="walk-drive-fetch-time">{retrievalLabel}</p>
        {closed && crossing.hours && (
          <p className="mb-4 text-sm text-slate-700 dark:text-slate-300">
            {language === 'en' ? 'Posted CBP hours: ' : 'Horario publicado por CBP: '}{crossing.hours}
          </p>
        )}
        <Link to={`/crossing/${canonicalSlug}/`} className="inline-flex items-center gap-1 text-sm font-medium text-emerald-700 dark:text-emerald-400 hover:underline">
          {language === 'en' ? `Open ${crossing.name} live page` : `Abrir página en vivo de ${crossing.name}`} <ArrowRight className="w-4 h-4" />
        </Link>
        {/* A paid listing stays up while CBP has no pedestrian report. */}
        <PortSponsor portNumber={crossing.port_number} placement={`walk-or-drive-${canonicalSlug}`} language={language} />
      </div>
    );
  }

  const verdictLabel = (v) => {
    if (v === 'walk') return language === 'en' ? 'Walk' : 'A pie';
    if (v === 'drive') return language === 'en' ? 'Drive' : 'En auto';
    return language === 'en' ? "It's a wash" : 'Está parejo';
  };

  return (
    <div className="p-3 sm:p-4 lg:p-6 max-w-[1100px] mx-auto">
      <div className="mb-3">
        <Link to="/" className="inline-flex items-center gap-1 text-xs text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white">
          <ArrowLeft className="w-3.5 h-3.5" />
          {language === 'en' ? 'All crossings' : 'Todos los cruces'}
        </Link>
      </div>

      <header className="mb-4">
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
          {sanYsidro
            ? (language === 'en' ? 'San Ysidro pedestrian wait time vs. driving' : 'San Ysidro: fila peatonal y en auto')
            : language === 'en'
            ? `Walk or drive across ${crossing.name}?`
            : `¿Cruzar a pie o en auto en ${crossing.name}?`}
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-1 inline-flex items-center gap-1.5">
          <Clock className="w-3.5 h-3.5" />
          {language === 'en'
            ? `Reported wait times from CBP, plus ${extraMinutes} min added to the foot total to cover parking and walking. Northbound only.`
            : `Tiempos reportados por CBP, más ${extraMinutes} min al total a pie para cubrir estacionar y caminar. Solo hacia EE.UU.`}
        </p>
        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400" data-testid="walk-drive-fetch-time">{retrievalLabel}</p>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{language === 'en'
          ? 'Lane report times may differ. A recent fetch does not establish how recent each CBP report is.'
          : 'Las horas de reporte pueden variar por carril. Una consulta reciente no confirma la antigüedad de cada reporte de CBP.'}</p>
      </header>

      {sanYsidro && (
        <section className="mb-4 rounded-xl border border-slate-200 bg-white p-4 text-sm dark:border-gray-700 dark:bg-gray-900">
          <label className="flex flex-wrap items-center justify-between gap-2 font-semibold" htmlFor="walking-extra">
            {language === 'en' ? 'Extra time to park, walk and get a ride' : 'Tiempo extra para estacionarte, caminar y conseguir transporte'}
            <select id="walking-extra" className="min-h-11 rounded-lg border bg-white px-3 dark:bg-gray-900"
              value={extra} onChange={e => setExtra(Number(e.target.value))}>
              {Array.from({ length: 25 }, (_, i) => <option key={i} value={i * 5}>{i * 5} min</option>)}
            </select>
          </label>
          <label className="flex min-h-11 items-center gap-2">
            <input type="checkbox" checked={includeReady} onChange={e => setIncludeReady(e.target.checked)} />
            {language === 'en' ? 'Include pedestrian Ready Lane if eligible' : 'Incluir Ready Lane peatonal si puedo usarla'}
          </label>
          <p aria-live="polite" className="font-semibold text-emerald-800 dark:text-emerald-300">
            {usableSnapshot && bestFootWait && veh != null
              ? (language === 'en'
                ? `On foot: ${bestFootWait.minutes} + ${extra} = ${bestFootWait.minutes + extra} min. By car: ${veh} min.`
                : `A pie: ${bestFootWait.minutes} + ${extra} = ${bestFootWait.minutes + extra} min. En auto: ${veh} min.`)
              : (language === 'en' ? 'No current comparison for these lanes.' : 'No hay una comparación actual para estos carriles.')}
          </p>
          <p className="mt-2">{language === 'en'
            ? 'CBP reports a single pedestrian wait per lane type here. This feed does not separate PedEast and PedWest.'
            : 'CBP reporta una espera peatonal por tipo de carril. Estos datos no separan PedEast y PedWest.'}</p>
          <Link className="mt-2 inline-block underline" to={language === 'en' ? '/blog/san-ysidro-weekend-walk-or-drive/' : '/blog/san-ysidro-a-pie-o-en-auto-fin-de-semana/'}>
            {language === 'en' ? 'See 18 weekend comparisons at San Ysidro' : 'Ver 18 comparaciones de fin de semana en San Ysidro'}
          </Link>
        </section>
      )}

      {!usableSnapshot && <p className="mb-4 rounded-lg border border-slate-300 p-4 text-sm dark:border-gray-700" data-testid="walk-drive-unavailable">{language === 'en'
        ? 'Walk-or-drive recommendation unavailable: the snapshot is stale or its fetch time cannot be verified. These are retained reports; check CBP before leaving.'
        : 'Recomendación entre caminar o manejar no disponible: la consulta está desactualizada o no se puede verificar su hora. Estos son reportes guardados; consulta CBP antes de salir.'}</p>}

      {recommendation && (
        <div className={`mb-4 rounded-lg border px-4 py-3 ${
          recommendation.verdict === 'walk'
            ? 'border-emerald-300 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-950/40'
            : recommendation.verdict === 'drive'
              ? 'border-sky-300 bg-sky-50 dark:border-sky-800 dark:bg-sky-950/40'
              : 'border-slate-300 bg-slate-50 dark:border-gray-700 dark:bg-gray-900/40'
        }`}>
          <div className={`text-[10px] uppercase tracking-wider font-semibold mb-0.5 ${
            recommendation.verdict === 'walk' ? 'text-emerald-800 dark:text-emerald-300'
              : recommendation.verdict === 'drive' ? 'text-sky-800 dark:text-sky-300'
              : 'text-slate-600 dark:text-slate-400'
          }`}>
            {language === 'en' ? 'Comparison from reported waits, not a personal recommendation' : 'Comparación con esperas reportadas, no una recomendación personal'}
          </div>
          <p className="text-sm text-slate-900 dark:text-white">
            {(() => {
              const r = recommendation;
              if (r.verdict === 'walk') {
                const laneEn = r.via === 'ready' ? 'Ready Lane pedestrian' : 'standard pedestrian';
                const laneEs = r.via === 'ready' ? 'peatonal Ready Lane' : 'peatonal estándar';
                const readyEn = r.via === 'ready' ? ' Ready Lane requires an RFID-enabled document.' : '';
                const readyEs = r.via === 'ready' ? ' Ready Lane requiere un documento con RFID.' : '';
                return language === 'en'
                  ? `On these reports, walking is shorter. The ${laneEn} wait plus ${extraMinutes} min assumed for parking and walking totals ${r.footTotal} min, vs ${veh} min in the standard car lane. That is about ${r.savings} min less, if you can use that lane and your trip works on foot.${readyEn}`
                  : `Con estos reportes, a pie es más corto. La espera ${laneEs} más ${extraMinutes} min supuestos para estacionar y caminar suma ${r.footTotal} min, contra ${veh} min en el carril estándar de auto. Son unos ${r.savings} min menos, si puedes usar ese carril y tu viaje funciona a pie.${readyEs}`;
              }
              if (r.verdict === 'drive') {
                return language === 'en'
                  ? `On these reports, driving is shorter. ${veh} min in the standard car lane vs ${r.footTotal} min on foot, including ${extraMinutes} min assumed for parking and walking. That is about ${r.savings} min less.`
                  : `Con estos reportes, en auto es más corto. ${veh} min en el carril estándar de auto contra ${r.footTotal} min a pie, incluyendo ${extraMinutes} min supuestos para estacionar y caminar. Son unos ${r.savings} min menos.`;
              }
              return language === 'en'
                ? `It's a wash. Vehicle wait is ${veh} min, foot total ${r.footTotal} min (within ±${RECOMMEND_GAP_MIN}). Pick whichever is more convenient for your destination on the U.S. side.`
                : `Está parejo. Espera en auto: ${veh} min, total a pie: ${r.footTotal} min (dentro de ±${RECOMMEND_GAP_MIN}). Elige lo más conveniente para tu destino del lado de EE.UU.`;
            })()}
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 mb-4">
        <PanelCard
          icon={Car}
          title={language === 'en' ? 'Drive (standard)' : 'En auto (estándar)'}
          wait={veh}
          reportTime={crossing.lanes?.passenger_standard?.update_time}
          sub={vehReady != null
            ? `Ready Lane: ${vehReady} min (${reportTimeLabel(crossing.lanes?.passenger_ready?.update_time, language)}) · SENTRI: ${vehSentri ?? '—'} min (${reportTimeLabel(crossing.lanes?.passenger_sentri?.update_time, language)})`
            : (language === 'en' ? 'CBP standard passenger lane' : 'Carril estándar de pasajero CBP')}
          lang={language}
          recommendedLabel={recommendation?.verdict === 'drive' ? (language === 'en' ? 'Recommended' : 'Recomendado') : null}
        />
        <PanelCard
          icon={User}
          title={language === 'en' ? 'Walk (standard)' : 'A pie (estándar)'}
          wait={ped}
          reportTime={crossing.lanes?.pedestrian_standard?.update_time}
          sub={language === 'en'
            ? `Add ~${extraMinutes} min for parking + walking`
            : `Agrega ~${extraMinutes} min por estacionar + caminar`}
          lang={language}
          recommendedLabel={recommendation?.verdict === 'walk' && recommendation?.via === 'standard' ? (language === 'en' ? 'Recommended' : 'Recomendado') : null}
        />
        <PanelCard
          icon={User}
          title={language === 'en' ? 'Walk (Ready Lane)' : 'A pie (Ready Lane)'}
          wait={pedReady}
          reportTime={crossing.lanes?.pedestrian_ready?.update_time}
          sub={language === 'en'
            ? `Requires RFID document. Add ~${extraMinutes} min for parking + walking`
            : `Requiere documento con RFID. Agrega ~${extraMinutes} min por estacionar + caminar`}
          lang={language}
          recommendedLabel={recommendation?.verdict === 'walk' && recommendation?.via === 'ready' ? (language === 'en' ? 'Recommended' : 'Recomendado') : null}
        />
      </div>

      <section className="mb-6">
        <h2 className="text-base font-semibold text-slate-900 dark:text-white mb-2">
          {language === 'en' ? 'Things this calculation does not include' : 'Cosas que este cálculo no incluye'}
        </h2>
        <ul className="text-sm text-slate-700 dark:text-slate-300 space-y-1.5 list-disc pl-5">
          <li>
            {language === 'en'
              ? 'Parking fees in Mexico. Include time to find a spot in your walking estimate.'
              : 'Costo de estacionamiento en México. Incluye el tiempo de buscar lugar en tu estimación a pie.'}
          </li>
          <li>
            {language === 'en'
              ? 'Fares and pickup delays after you cross. Allow for the trip from the exit to your destination.'
              : 'Costo del transporte y demoras después de cruzar. Considera el trayecto hasta tu destino.'}
          </li>
          <li>
            {language === 'en'
              ? 'Whether you actually need your car on the U.S. side. If your destination is far from transit, walking can save wait time but cost you more elsewhere.'
              : 'Si realmente necesitas tu auto del lado de EE.UU. Si tu destino está lejos del transporte público, caminar te ahorra espera pero te puede costar más en otros lados.'}
          </li>
          <li>
            {language === 'en'
              ? 'Pedestrian-lane operating hours and Ready Lane staffing. Verify before committing.'
              : 'Horario del carril peatonal y personal del Ready Lane. Verifica antes de comprometerte.'}
          </li>
        </ul>
      </section>

      <PortSponsor portNumber={crossing.port_number} placement={`walk-or-drive-${canonicalSlug}`} language={language} />

      <div className="mb-6 flex flex-wrap gap-3 text-sm">
        <Link
          to={`/crossing/${canonicalSlug}/`}
          className="inline-flex items-center gap-1 font-medium text-emerald-700 dark:text-emerald-400 hover:underline"
        >
          {language === 'en' ? `${crossing.name} live page` : `Página en vivo de ${crossing.name}`} <ArrowRight className="w-4 h-4" />
        </Link>
        <Link
          to={`/best-time/${canonicalSlug}/`}
          className="inline-flex items-center gap-1 font-medium text-emerald-700 dark:text-emerald-400 hover:underline"
        >
          {language === 'en' ? `Best time to cross ${crossing.name}` : `Mejor hora para cruzar ${crossing.name}`} <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      <footer className="text-xs text-slate-500 border-t border-slate-200 dark:border-gray-700 pt-3">
        {language === 'en' ? 'Source: ' : 'Fuente: '}
        <a href="https://bwt.cbp.gov/" className="underline" target="_blank" rel="noopener noreferrer">
          U.S. Customs and Border Protection
        </a>
      </footer>
    </div>
  );
}
