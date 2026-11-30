import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Check, Copy } from 'lucide-react';
import { updatePageMeta, resetPageMeta } from '@/lib/seo';
import { track } from '@/lib/analytics';
import { subscribeToBorderData } from '@/lib/liveDataSubscription';
import { buildSlugMap } from '@/lib/slugs';
import { crossingDisplayName } from '@/lib/crossingNames';
import { CITIES } from '@/lib/sponsors';
import { buildEmbedSnippet, embedPath, sizesFor, WIDGET_GUIDE_PATH, WIDGET_META } from '@/lib/embedWidget';

const WIDGET_COPY = {
  en: {
    ...WIDGET_META.en,
    back: 'All crossings',
    lead: 'Show official CBP wait times on your own site. Pick a crossing or a whole border city, copy the code, and paste it into any page. Free, with no sign-up and no API key.',
    builder: 'Build your widget',
    kind: 'Show',
    kindCrossing: 'One crossing',
    kindCity: 'A border city',
    crossing: 'Crossing',
    city: 'City',
    theme: 'Theme',
    light: 'Light',
    dark: 'Dark',
    language: 'Language',
    size: 'Size',
    responsive: 'Responsive',
    preview: 'Preview',
    code: 'Code',
    codeHelp: 'Paste this where you want the widget. Keep the link under it: that is how readers find the full page.',
    copy: 'Copy code',
    copied: 'Copied',
    showsTitle: 'What it shows',
    shows: [
      'The northbound standard passenger wait that CBP reports, in minutes.',
      'The time CBP gave for that report, and when Border Pulse last fetched it.',
      'A stale snapshot is labeled as stale, not shown as a current wait.',
      'The city widget lists every crossing into that city and marks the shortest while the data is fresh.',
    ],
    rulesTitle: 'The rules',
    rules: [
      'Free to use on any site, commercial or not.',
      'The widget has no ads.',
      'Keep the "by Border Pulse" link visible under the widget.',
      'Waits come from U.S. Customs and Border Protection. Border Pulse does not edit them.',
      'The widget counts page views with the same cookieless analytics borderpulse.com uses.',
    ],
    whereTitle: 'Where to paste it',
    where: 'Anywhere that accepts HTML: a Custom HTML block in WordPress, a Code block in Squarespace, Embed code in Wix, an Embed element in Webflow, or Embed in Google Sites.',
    goodTitle: 'Good for',
    good: [
      'Local news, radio and TV sites',
      'Dental, medical and pharmacy sites with cross-border patients',
      'Hotels, travel and tour pages',
      'Schools, employers and anyone with daily commuters',
      'Community, church and event pages',
    ],
  },
  es: {
    ...WIDGET_META.es,
    back: 'Todos los cruces',
    lead: 'Muestra los tiempos de espera oficiales de CBP en tu propio sitio. Elige un cruce o una ciudad fronteriza, copia el código y pégalo en cualquier página. Gratis, sin registro y sin API key.',
    builder: 'Arma tu widget',
    kind: 'Mostrar',
    kindCrossing: 'Un cruce',
    kindCity: 'Una ciudad fronteriza',
    crossing: 'Cruce',
    city: 'Ciudad',
    theme: 'Tema',
    light: 'Claro',
    dark: 'Oscuro',
    language: 'Idioma',
    size: 'Tamaño',
    responsive: 'Adaptable',
    preview: 'Vista previa',
    code: 'Código',
    codeHelp: 'Pega esto donde quieras el widget. Deja el enlace de abajo: así tus lectores encuentran la página completa.',
    copy: 'Copiar código',
    copied: 'Copiado',
    showsTitle: 'Qué muestra',
    shows: [
      'La espera hacia EE.UU. en el carril de auto estándar que reporta CBP, en minutos.',
      'La hora que CBP dio para ese reporte y cuándo Border Pulse lo consultó por última vez.',
      'Una consulta desactualizada se marca como tal, no como espera actual.',
      'El widget de ciudad muestra todos los cruces de esa ciudad y marca el de menor espera mientras los datos están al día.',
    ],
    rulesTitle: 'Las reglas',
    rules: [
      'Gratis en cualquier sitio, comercial o no.',
      'El widget no tiene anuncios.',
      'Deja visible el enlace "por Border Pulse" debajo del widget.',
      'Las esperas vienen de la Oficina de Aduanas y Protección Fronteriza de EE.UU. (CBP). Border Pulse no las modifica.',
      'El widget cuenta visitas con la misma analítica sin cookies que usa borderpulse.com.',
    ],
    whereTitle: 'Dónde pegarlo',
    where: 'En cualquier lugar que acepte HTML: un bloque HTML personalizado en WordPress, un bloque de código en Squarespace, Insertar código en Wix, un elemento Embed en Webflow o Insertar en Google Sites.',
    goodTitle: 'Ideal para',
    good: [
      'Sitios de noticias, radio y televisión locales',
      'Consultorios dentales, médicos y farmacias con pacientes del otro lado',
      'Hoteles, agencias de viaje y tours',
      'Escuelas, empleadores y cualquiera con gente que cruza a diario',
      'Páginas comunitarias, de iglesias y de eventos',
    ],
  },
};

const DEFAULT_CROSSING = 'san-ysidro';

export default function WidgetGuide({ lang = 'en' }) {
  const es = lang === 'es';
  const t = es ? WIDGET_COPY.es : WIDGET_COPY.en;
  const [params] = useSearchParams();

  const [crossings, setCrossings] = useState([]);
  useEffect(() => subscribeToBorderData(doc => setCrossings(doc.crossings || [])), []);

  const crossingOptions = useMemo(() => {
    if (!crossings.length) return [];
    const { portToSlug } = buildSlugMap(crossings);
    return crossings
      .map(c => ({ slug: portToSlug[c.port_number], label: crossingDisplayName(c, es ? 'es' : 'en') }))
      .filter(o => o.slug)
      .sort((a, b) => a.label.localeCompare(b.label, es ? 'es' : 'en'));
  }, [crossings, es]);

  const initialCity = CITIES.some(c => c.id === params.get('city')) ? params.get('city') : null;
  const [kind, setKind] = useState(initialCity ? 'city' : 'crossing');
  const [crossingSlug, setCrossingSlug] = useState(params.get('crossing') || DEFAULT_CROSSING);
  const [cityId, setCityId] = useState(initialCity || CITIES[0].id);
  const [theme, setTheme] = useState('light');
  const [widgetLang, setWidgetLang] = useState(es ? 'es' : 'en');
  const [sizeId, setSizeId] = useState('sm');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const canonical = `https://borderpulse.com${es ? WIDGET_GUIDE_PATH.es : WIDGET_GUIDE_PATH.en}`;
    updatePageMeta({ title: t.title, description: t.desc, ogTitle: t.title, ogDescription: t.desc, ogUrl: canonical, canonical, lang: es ? 'es' : 'en' });
    return () => resetPageMeta();
  }, [es, t]);

  const city = CITIES.find(c => c.id === cityId) || CITIES[0];
  const selectedCrossing = crossingOptions.find(o => o.slug === crossingSlug);
  const id = kind === 'city' ? city.id : crossingSlug;
  const label = kind === 'city' ? city.name : (selectedCrossing?.label || crossingSlug);
  const sizes = sizesFor(kind, city.crossings.length);
  const size = sizes.find(s => s.id === sizeId) || sizes[0];
  const snippet = buildEmbedSnippet({ kind, id, label, theme, lang: widgetLang, size });
  const previewSrc = embedPath({ kind, id, theme, lang: widgetLang });

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(snippet);
      track('embed-copy', { kind, slug: id, theme, lang: widgetLang, size: sizeId, source: 'guide' });
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch (e) {
      console.warn(e);
    }
  };

  const section = 'rounded-xl border border-slate-200 bg-white/80 p-4 dark:border-gray-700 dark:bg-gray-900/50 sm:p-5';
  const labelClass = 'text-[11px] font-medium uppercase tracking-wide text-slate-600 dark:text-slate-300';
  const selectClass = 'mt-1 w-full min-h-11 rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm dark:border-gray-700 dark:bg-gray-900';
  const sizeLabel = (s) => (s.w === '100%' ? t.responsive : `${s.w} × ${s.h}`);

  return (
    <div className="mx-auto max-w-[900px] p-4 sm:p-6">
      <div className="mb-5">
        <Link to={es ? '/es/' : '/'} className="-ml-2 inline-flex min-h-11 items-center gap-1 rounded-md px-3 text-sm font-medium hover:bg-slate-100 dark:hover:bg-gray-800">
          <ArrowLeft className="h-3.5 w-3.5" />{t.back}
        </Link>
      </div>

      <header className="mb-6">
        <h1 className="text-2xl font-bold text-slate-950 dark:text-white sm:text-3xl">{t.h1}</h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{t.lead}</p>
      </header>

      <div className="space-y-4">
        <section className={section} aria-labelledby="widget-builder">
          <h2 id="widget-builder" className="font-semibold text-slate-900 dark:text-white">{t.builder}</h2>

          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="widget-kind" className={labelClass}>{t.kind}</label>
              <select id="widget-kind" className={selectClass} value={kind} onChange={(e) => { setKind(e.target.value); setSizeId('sm'); }}>
                <option value="crossing">{t.kindCrossing}</option>
                <option value="city">{t.kindCity}</option>
              </select>
            </div>
            {kind === 'city' ? (
              <div>
                <label htmlFor="widget-city" className={labelClass}>{t.city}</label>
                <select id="widget-city" className={selectClass} value={cityId} onChange={(e) => setCityId(e.target.value)}>
                  {CITIES.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
            ) : (
              <div>
                <label htmlFor="widget-crossing" className={labelClass}>{t.crossing}</label>
                <select id="widget-crossing" className={selectClass} value={crossingSlug} onChange={(e) => setCrossingSlug(e.target.value)}>
                  {!selectedCrossing && <option value={crossingSlug}>{crossingSlug}</option>}
                  {crossingOptions.map(o => <option key={o.slug} value={o.slug}>{o.label}</option>)}
                </select>
              </div>
            )}
            <div>
              <label htmlFor="widget-theme" className={labelClass}>{t.theme}</label>
              <select id="widget-theme" className={selectClass} value={theme} onChange={(e) => setTheme(e.target.value)}>
                <option value="light">{t.light}</option>
                <option value="dark">{t.dark}</option>
              </select>
            </div>
            <div>
              <label htmlFor="widget-lang" className={labelClass}>{t.language}</label>
              <select id="widget-lang" className={selectClass} value={widgetLang} onChange={(e) => setWidgetLang(e.target.value)}>
                <option value="en">English</option>
                <option value="es">Español</option>
              </select>
            </div>
            <div>
              <label htmlFor="widget-size" className={labelClass}>{t.size}</label>
              <select id="widget-size" className={selectClass} value={size.id} onChange={(e) => setSizeId(e.target.value)}>
                {sizes.map(s => <option key={s.id} value={s.id}>{sizeLabel(s)}</option>)}
              </select>
            </div>
          </div>

          <div className="mt-4">
            <div className={`${labelClass} mb-1`}>{t.preview}</div>
            <div className="flex items-center justify-center overflow-hidden rounded-md border border-slate-200 bg-slate-100 p-3 dark:border-gray-700 dark:bg-gray-900">
              <iframe
                key={previewSrc}
                src={previewSrc}
                title={t.preview}
                width={size.w === '100%' ? '100%' : size.w}
                height={size.h}
                style={{ border: 0, maxWidth: '100%' }}
                loading="lazy"
              />
            </div>
          </div>

          <div className="mt-4">
            <label htmlFor="widget-code" className={`${labelClass} mb-1 block`}>{t.code}</label>
            <p className="mb-2 text-xs text-slate-500 dark:text-slate-400">{t.codeHelp}</p>
            <textarea
              id="widget-code"
              readOnly
              value={snippet}
              className="h-28 w-full rounded-md border border-slate-300 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-800 dark:border-gray-700 dark:bg-gray-900 dark:text-slate-200"
              onClick={(e) => e.target.select()}
            />
            <button
              type="button"
              onClick={copy}
              className="mt-2 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-md bg-slate-900 px-4 text-sm font-medium text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200"
            >
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copied ? t.copied : t.copy}
            </button>
          </div>
        </section>

        <section className={section} aria-labelledby="widget-shows">
          <h2 id="widget-shows" className="font-semibold text-slate-900 dark:text-white">{t.showsTitle}</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700 dark:text-slate-300">
            {t.shows.map(line => <li key={line}>{line}</li>)}
          </ul>
        </section>

        <section className={section} aria-labelledby="widget-rules">
          <h2 id="widget-rules" className="font-semibold text-slate-900 dark:text-white">{t.rulesTitle}</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700 dark:text-slate-300">
            {t.rules.map(line => <li key={line}>{line}</li>)}
          </ul>
        </section>

        <section className={section} aria-labelledby="widget-where">
          <h2 id="widget-where" className="font-semibold text-slate-900 dark:text-white">{t.whereTitle}</h2>
          <p className="mt-2 text-sm text-slate-700 dark:text-slate-300">{t.where}</p>
        </section>

        <section className={section} aria-labelledby="widget-good">
          <h2 id="widget-good" className="font-semibold text-slate-900 dark:text-white">{t.goodTitle}</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700 dark:text-slate-300">
            {t.good.map(line => <li key={line}>{line}</li>)}
          </ul>
        </section>
      </div>
    </div>
  );
}
