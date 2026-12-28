import React, { Suspense, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import { listPosts, pillarLabel } from '@/lib/blog-runtime';
import { resetPageMeta, updatePageMeta } from '@/lib/seo';
import { usePersistentLanguage } from '@/lib/useLanguage';
import { GOOGLE_ADS_ENABLED } from '@/lib/googleAds';
// One Google spot at the bottom of the guide list.
const GoogleAdBanner = GOOGLE_ADS_ENABLED ? React.lazy(() => import('@/components/ads/GoogleAdBanner')) : null;

const PILLARS = ['crossing-guides', 'data-analysis', 'policy-programs', 'traveler-tips'];

const STRINGS = {
  en: {
    title: 'BorderPulse Blog',
    subtitle:
      'Data-driven guides to crossing the U.S.-Mexico border. Hour by hour patterns, neutral program explainers, and trip planning for the people who actually cross. Every program rule links to the official source.',
    none: 'No matching guides.',
    all: 'All',
    allTopics: 'All topics',
    filter: 'Filter posts by language',
    topicFilter: 'Filter posts by topic',
    searchPlaceholder: 'Search guides (SENTRI, Juárez, Tijuana, pedestrian…)',
    searchLabel: 'Search guides',
    clearSearch: 'Clear search',
    resetFilters: 'Show all guides',
  },
  es: {
    title: 'Blog de BorderPulse',
    subtitle:
      'Guías basadas en datos para cruzar la frontera EE.UU.-México. Patrones hora por hora, explicaciones neutrales de programas y planeación de viaje para quienes cruzan a diario. Cada regla enlaza a su fuente oficial.',
    none: 'No hay guías que coincidan.',
    all: 'Todos',
    allTopics: 'Todos los temas',
    filter: 'Filtrar posts por idioma',
    topicFilter: 'Filtrar posts por tema',
    searchPlaceholder: 'Buscar guías (SENTRI, Juárez, Tijuana, a pie…)',
    searchLabel: 'Buscar guías',
    clearSearch: 'Borrar búsqueda',
    resetFilters: 'Ver todas las guías',
  },
};

function normalizeText(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function formatDate(iso, lang) {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const locale = lang === 'es' ? 'es-MX' : 'en-US';
  return dt.toLocaleDateString(locale, { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' });
}

export default function Blog() {
  const language = usePersistentLanguage();
  const t = STRINGS[language] || STRINGS.en;
  const [filter, setFilter] = useState('all');
  const [pillar, setPillar] = useState('all');
  const [query, setQuery] = useState('');
  const en = listPosts({ lang: 'en' });
  const es = listPosts({ lang: 'es' });
  // Keep every guide discoverable in "All" while showing the reader's active
  // language first instead of interleaving EN/ES duplicates back to back.
  const all = useMemo(() => [...en, ...es].sort((a, b) => {
    const aMatch = (a.frontmatter.lang || 'en') === language ? 1 : 0;
    const bMatch = (b.frontmatter.lang || 'en') === language ? 1 : 0;
    if (aMatch !== bMatch) return bMatch - aMatch;
    return (b.frontmatter.date || '').localeCompare(a.frontmatter.date || '');
  }), [en, es, language]);

  const langPosts = filter === 'en' ? en : filter === 'es' ? es : all;
  const posts = useMemo(() => {
    const needle = normalizeText(query.trim());
    return langPosts.filter((p) => {
      const fm = p.frontmatter;
      if (pillar !== 'all' && fm.pillar !== pillar) return false;
      if (!needle) return true;
      const haystack = normalizeText([fm.title, fm.description, ...(fm.tags || [])].join(' '));
      return haystack.includes(needle);
    });
  }, [langPosts, pillar, query]);

  useEffect(() => {
    const title = 'BorderPulse Blog | Crossing data, guides, and program explainers';
    const description = 'Data-driven guides to crossing the U.S.-Mexico border. Hour by hour patterns, neutral program explainers, and trip planning. Every program rule links to the official source.';
    updatePageMeta({
      title,
      description,
      ogTitle: title,
      ogDescription: description,
      ogUrl: 'https://borderpulse.com/blog/',
      canonical: 'https://borderpulse.com/blog/',
    });
    return () => resetPageMeta();
  }, []);

  const tabClass = (active) =>
    `min-h-11 px-3 py-1.5 text-xs font-medium rounded-full transition-colors ${
      active
        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300'
        : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-gray-800 dark:text-slate-300 dark:hover:bg-gray-700'
    }`;

  return (
    <div className="p-3 sm:p-4 lg:p-6 max-w-[860px] mx-auto">
      <header className="mb-6">
        <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white">
          {t.title}
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 max-w-prose">
          {filter === 'es' || (filter === 'all' && language === 'es') ? STRINGS.es.subtitle : STRINGS.en.subtitle}
        </p>
      </header>

      <div className="mb-6 space-y-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <input
            type="search"
            inputMode="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.searchPlaceholder}
            aria-label={t.searchLabel}
            className="h-11 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-11 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-emerald-600/30 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label={t.clearSearch}
              className="absolute right-0 top-0 flex h-11 w-11 items-center justify-center rounded-md hover:bg-slate-100 dark:hover:bg-gray-800"
            >
              <X className="h-4 w-4 text-slate-400" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2" role="group" aria-label={t.filter}>
          <button type="button" onClick={() => setFilter('all')} className={tabClass(filter === 'all')} aria-pressed={filter === 'all'}>
            {t.all} ({all.length})
          </button>
          <button type="button" onClick={() => setFilter('en')} className={tabClass(filter === 'en')} aria-pressed={filter === 'en'}>
            English ({en.length})
          </button>
          <button type="button" onClick={() => setFilter('es')} className={tabClass(filter === 'es')} aria-pressed={filter === 'es'}>
            Español ({es.length})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2" role="group" aria-label={t.topicFilter}>
          <button type="button" onClick={() => setPillar('all')} className={tabClass(pillar === 'all')} aria-pressed={pillar === 'all'}>
            {t.allTopics}
          </button>
          {PILLARS.map((key) => (
            <button key={key} type="button" onClick={() => setPillar(key)} className={tabClass(pillar === key)} aria-pressed={pillar === key}>
              {pillarLabel(key, language)}
            </button>
          ))}
        </div>
      </div>

      {posts.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center dark:border-gray-700">
          <p className="text-sm text-slate-600 dark:text-slate-300">{t.none}</p>
          {(query || pillar !== 'all' || filter !== 'all') && (
            <button
              type="button"
              onClick={() => { setQuery(''); setPillar('all'); setFilter('all'); }}
              className="mt-3 inline-flex min-h-11 items-center rounded-md bg-emerald-700 px-3 text-xs font-semibold text-white hover:bg-emerald-800"
            >
              {t.resetFilters}
            </button>
          )}
        </div>
      ) : (
        <ul className="space-y-6">
          {posts.map((p) => {
            const fm = p.frontmatter;
            const lang = fm.lang || 'en';
            return (
              <li
                key={p.slug}
                className="border-b border-slate-200 dark:border-gray-800 pb-6 last:border-b-0"
              >
                <div className="flex items-center gap-2 text-xs uppercase tracking-wide font-semibold">
                  <span className="text-emerald-700 dark:text-emerald-400">{pillarLabel(fm.pillar, lang)}</span>
                  <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-gray-800 text-slate-600 dark:text-slate-300 text-[10px] tracking-normal">
                    {lang.toUpperCase()}
                  </span>
                </div>
                <h2 className="mt-1 text-xl sm:text-2xl font-semibold text-slate-900 dark:text-white">
                  <Link to={`/blog/${p.slug}/`} className="hover:underline" lang={lang}>
                    {fm.title}
                  </Link>
                </h2>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-300" lang={lang}>{fm.description}</p>
                <p className="mt-2 text-xs text-slate-500">{formatDate(fm.date, lang)}</p>
              </li>
            );
          })}
        </ul>
      )}

      {GoogleAdBanner && <Suspense fallback={null}><GoogleAdBanner language={language} className="mt-8" /></Suspense>}
    </div>
  );
}
