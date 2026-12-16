import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Database, Lock, RefreshCw, BookOpen, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { updatePageMeta, resetPageMeta } from '@/lib/seo';
import { ABOUT_META } from '@/lib/pageMeta';
import { usePersistentLanguage } from '@/lib/useLanguage';
import { aboutContent } from '@/lib/aboutContent';

function StatCard({ value, label, sub }) {
  return (
    <div className="rounded-lg border border-slate-200 dark:border-gray-700 bg-white dark:bg-gray-900/40 p-4">
      <div className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tabular-nums">{value}</div>
      <div className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400 mt-1">{label}</div>
      {sub && <div className="text-[11px] text-slate-500 dark:text-slate-500 mt-1">{sub}</div>}
    </div>
  );
}

export default function About() {
  const language = usePersistentLanguage();
  const [stats, setStats] = useState(null);
  const content = aboutContent(language);

  useEffect(() => {
    let cancelled = false;
    fetch('/data/stats.json')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (!cancelled) setStats(d); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    const { title, description } = ABOUT_META[language === 'en' ? 'en' : 'es'];
    updatePageMeta({
      title,
      description,
      ogTitle: title,
      ogDescription: description,
      ogUrl: 'https://borderpulse.com/about/',
      canonical: 'https://borderpulse.com/about/',
    });
    return () => resetPageMeta();
  }, [language]);

  const statTiles = useMemo(() => {
    if (!stats) return [];
    return [
      {
        value: stats.crossings,
        label: language === 'en' ? 'Land ports tracked' : 'Puertos rastreados',
      },
      {
        value: stats.total_samples ? stats.total_samples.toLocaleString() : '—',
        label: language === 'en' ? 'Wait-time samples' : 'Muestras de espera',
        sub: language === 'en'
          ? `${stats.lookback_days || 30}-day rolling`
          : `Rotativa ${stats.lookback_days || 30} días`,
      },
      {
        value: 'CBP',
        label: language === 'en' ? 'Source of record' : 'Fuente original',
        sub: language === 'en' ? 'Reported lane waits' : 'Esperas reportadas por carril',
      },
      {
        value: stats.blog_posts ?? '—',
        label: language === 'en' ? 'Blog posts' : 'Posts del blog',
        sub: language === 'en'
          ? `${stats.blog_posts_en ?? 0} EN · ${stats.blog_posts_es ?? 0} ES`
          : `${stats.blog_posts_en ?? 0} EN · ${stats.blog_posts_es ?? 0} ES`,
      },
    ];
  }, [stats, language]);

  return (
    <div className="p-3 sm:p-4 lg:p-6 max-w-[900px] mx-auto">
      <div className="mb-3">
        <Button asChild variant="ghost" size="sm" className="gap-1 min-h-11 -ml-2">
          <Link to="/">
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="text-xs">{language === 'en' ? 'All crossings' : 'Todos los cruces'}</span>
          </Link>
        </Button>
      </div>

      <header className="mb-6">
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">{content.h1}</h1>
        <p className="text-base text-slate-700 dark:text-slate-300 mt-2 leading-relaxed">{content.intro}</p>
      </header>

      {/* What it is, who runs it, how it is paid for, contact: the same text the prerender writes. */}
      {content.sections.map((section) => (
        <section key={section.id} id={section.id} className="mb-6 scroll-mt-20">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white mb-2">{section.heading}</h2>
          <div className="space-y-3 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
            {section.paragraphs.map((text) => <p key={text.slice(0, 40)}>{text}</p>)}
          </div>
        </section>
      ))}
      <nav aria-label={language === 'en' ? 'More about BorderPulse' : 'Más sobre BorderPulse'} className="mb-8 flex flex-wrap gap-x-4 gap-y-1 text-sm">
        {content.links.map((link) => (
          <Link key={link.href} to={link.href} className="inline-flex min-h-9 items-center font-medium text-emerald-800 underline underline-offset-2 dark:text-emerald-300">{link.label}</Link>
        ))}
      </nav>

      {/* Public stats */}
      <section className="mb-8">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-white uppercase tracking-wide mb-3">
          {language === 'en' ? 'By the numbers' : 'En números'}
        </h2>
        {stats ? (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {statTiles.map((t) => (
              <StatCard key={t.label} value={t.value} label={t.label} sub={t.sub} />
            ))}
          </div>
        ) : (
          <div className="text-xs text-slate-500">{language === 'en' ? 'Loading stats…' : 'Cargando estadísticas…'}</div>
        )}
        {stats?.generated_at && (
          <div className="text-[10px] text-slate-600 dark:text-slate-400 mt-2">
            {language === 'en' ? 'Snapshot generated ' : 'Snapshot generado '}
            {new Date(stats.generated_at).toLocaleString(language === 'es' ? 'es-MX' : 'en-US')}
          </div>
        )}
      </section>

      {/* Methodology */}
      <section className="mb-8">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-white uppercase tracking-wide mb-3 flex items-center gap-2">
          <Database className="w-4 h-4 text-emerald-600" />
          {language === 'en' ? 'How the data works' : 'Cómo funcionan los datos'}
        </h2>
        <div className="space-y-3 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
          <p>
            {language === 'en'
              ? 'Northbound wait reports come from U.S. Customs and Border Protection (CBP). The dashboard requests the latest available snapshot, with a dated bundled copy as a fallback. Each lane’s CBP report clock may be older than the snapshot retrieval. Separately published 30-day history supports Standard passenger comparisons and historical lightest-hour patterns, not predictions.'
              : 'Los reportes hacia EE.UU. provienen de U.S. Customs and Border Protection (CBP). El panel solicita la versión más reciente disponible, con una copia fechada como respaldo. La hora del reporte de cada carril puede ser anterior a la consulta. El historial de 30 días se publica por separado y permite comparar auto estándar y explorar patrones de menor espera, no predicciones.'}
          </p>
          <p>
            {language === 'en'
              ? 'Southbound estimates are paused. The live product currently presents official northbound CBP data only.'
              : 'Las estimaciones hacia México están pausadas. El producto en vivo actualmente presenta solo datos oficiales de CBP hacia EE.UU.'}
          </p>
          <p>
            {language === 'en'
              ? 'Historical cells can pool neighboring hours within the same local weekday and need at least five samples to show a value. A Standard passenger card can use the crossing’s overall median when its matching hour is sparse. Missing waits stay unavailable; they are not treated as zero.'
              : 'Las celdas históricas pueden agrupar horas vecinas del mismo día local y requieren al menos cinco muestras para mostrar un valor. Una tarjeta de auto estándar puede usar la mediana general del cruce si faltan muestras para esa hora. Una espera no disponible no se convierte en cero.'}
          </p>
        </div>
      </section>

      {/* What runs in your browser */}
      <section className="mb-8">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-white uppercase tracking-wide mb-3 flex items-center gap-2">
          <Lock className="w-4 h-4 text-emerald-600" />
          {language === 'en' ? 'What runs in your browser' : 'Qué corre en tu navegador'}
        </h2>
        <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-300 list-disc pl-5">
          <li>
            {language === 'en'
              ? 'The site works without an account.'
              : 'El sitio funciona sin cuenta.'}
          </li>
          <li>
            {language === 'en'
              ? 'Page-view analytics are handled by Umami (anonymous, cookieless).'
              : 'La analítica de vistas la maneja Umami (anónima, sin cookies).'}
          </li>
          <li>
            {language === 'en'
              ? <>Local businesses support BorderPulse through sponsored listings. <Link to="/privacy/#advertising" className="underline">Privacy details</Link>.</>
              : <>Los negocios locales apoyan a BorderPulse con anuncios patrocinados. <Link to="/privacidad/#advertising" className="underline">Detalles de privacidad</Link>.</>}
          </li>
          <li>
            {language === 'en'
              ? 'If you choose nearby crossings, this browser saves the selected state and coordinates rounded to two decimal places to order nearby crossings.'
              : 'Si eliges cruces cercanos, este navegador guarda el estado seleccionado y las coordenadas redondeadas a dos decimales para ordenar los cruces cercanos.'}
          </li>
        </ul>
      </section>

      {/* Quick links */}
      <section className="mb-8 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Link
          to="/best-time/"
          className="rounded-lg border border-slate-200 dark:border-gray-700 bg-white dark:bg-gray-900/40 p-3 hover:bg-slate-50 dark:hover:bg-gray-800 transition-colors"
        >
          <div className="flex items-center gap-2 text-sm font-medium text-slate-900 dark:text-white">
            <RefreshCw className="w-4 h-4 text-emerald-600" />
            {language === 'en' ? 'Best time to cross' : 'Mejor hora para cruzar'}
            <ArrowRight className="w-3.5 h-3.5 ml-auto text-slate-400" />
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {stats?.crossings
              ? (language === 'en'
                ? `${stats.crossings} crossings, hour by hour`
                : `${stats.crossings} cruces, hora por hora`)
              : (language === 'en' ? 'Historical patterns where available' : 'Patrones históricos donde hay datos')}
          </div>
        </Link>
        <Link
          to={language === 'es' ? '/metodologia/' : '/methodology/'}
          className="rounded-lg border border-slate-200 dark:border-gray-700 bg-white dark:bg-gray-900/40 p-3 hover:bg-slate-50 dark:hover:bg-gray-800 transition-colors"
        >
          <div className="flex items-center gap-2 text-sm font-medium text-slate-900 dark:text-white">
            <Database className="w-4 h-4 text-emerald-600" />
            {language === 'en' ? 'Methodology' : 'Metodología'}
            <ArrowRight className="w-3.5 h-3.5 ml-auto text-slate-400" />
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {language === 'en' ? 'Sources, medians, and limits' : 'Fuentes, medianas y límites'}
          </div>
        </Link>
        <Link
          to="/blog/"
          className="rounded-lg border border-slate-200 dark:border-gray-700 bg-white dark:bg-gray-900/40 p-3 hover:bg-slate-50 dark:hover:bg-gray-800 transition-colors"
        >
          <div className="flex items-center gap-2 text-sm font-medium text-slate-900 dark:text-white">
            <BookOpen className="w-4 h-4 text-emerald-600" />
            {language === 'en' ? 'Blog' : 'Blog'}
            <ArrowRight className="w-3.5 h-3.5 ml-auto text-slate-400" />
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {language === 'en' ? 'Crossing data + program guides' : 'Datos de cruces + guías de programas'}
          </div>
        </Link>
      </section>

      {/* Disclaimer */}
      <footer className="text-xs text-slate-500 dark:text-slate-400 border-t border-slate-200 dark:border-gray-700 pt-3">
        <p>
          {language === 'en'
            ? 'BorderPulse is an independent project. Not affiliated with U.S. Customs and Border Protection or any government agency. Wait time data is sourced from CBP\'s public feed at '
            : 'BorderPulse es un proyecto independiente. No afiliado a U.S. Customs and Border Protection ni a ninguna agencia gubernamental. Los datos provienen del feed público de CBP en '}
          <a href="https://bwt.cbp.gov/" target="_blank" rel="noopener noreferrer" className="underline inline-flex items-center gap-1">
            bwt.cbp.gov <ExternalLink className="w-3 h-3" />
          </a>
          .
        </p>
      </footer>
    </div>
  );
}
