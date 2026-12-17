import { Suspense, useEffect, useState } from 'react';
import { Link, useParams, Navigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Copy, MessageCircle } from 'lucide-react';
import { MDXProvider } from '@mdx-js/react';
import { Button } from '@/components/ui/button';
import { getPost, getAuthor, pillarLabel, listPosts, postBody } from '@/lib/blog-runtime';
import { mdxComponents } from '@/components/blog/MdxComponents';
import { LangContext } from '@/lib/LangContext';
import { updatePageMeta, resetPageMeta } from '@/lib/seo';
import { track } from '@/lib/analytics';
import { blogHreflangs } from '@/lib/hreflang';
import AdsterraBanner from '@/components/ads/AdsterraBanner';
import { isMedicalGuide } from '@/lib/medicalGuide';
import { clinicPages } from '@/lib/clinicPages';

const STRINGS = {
  en: {
    allPosts: 'All posts',
    by: 'By',
    updated: 'Updated',
    footer: 'BorderPulse publishes data and links to official sources. Always verify program rules at',
    and: 'and',
    beforeTravel: 'before you travel.',
    alsoIn: 'Also available in',
    crossingSoon: 'Crossing soon?',
    nextStep: 'Check the latest official northbound wait report, then send this guide to someone who needs it.',
    currentWaits: 'Current wait times',
    copyLink: 'Copy guide link',
    copied: 'Guide link copied.',
    copyFailed: 'Copy failed. You can share this page from your browser.',
    madeByPerson: 'Researched and drafted with AI tools from the sources linked in this guide, and reviewed before publishing.',
    madeByAi: 'Written by AI, or from AI-assisted templates, using CBP data and recorded sources, and published without individual human review.',
    howMade: 'How guides are made',
    medicalTitle: 'Travel information, not medical advice',
    medicalBody: 'BorderPulse does not examine, rate or recommend any clinic, dentist, doctor or pharmacy, and the businesses named or listed here are independent. Check a provider’s license, talk with your own doctor before treatment, and check official rules for bringing medicine back.',
    terms: 'Terms of use',
    related: 'Related guides',
  },
  es: {
    allPosts: 'Todos los posts',
    by: 'Por',
    updated: 'Actualizado',
    footer: 'BorderPulse publica datos y enlaces a fuentes oficiales. Siempre verifica las reglas en',
    and: 'y',
    beforeTravel: 'antes de viajar.',
    alsoIn: 'Disponible en',
    crossingSoon: '¿Cruzarás pronto?',
    nextStep: 'Consulta el reporte oficial más reciente hacia EE. UU. y comparte esta guía con quien la necesite.',
    currentWaits: 'Tiempos de espera actuales',
    copyLink: 'Copiar enlace de la guía',
    copied: 'Enlace de la guía copiado.',
    copyFailed: 'No se pudo copiar. Puedes compartir esta página desde tu navegador.',
    madeByPerson: 'Investigada y redactada con herramientas de IA a partir de las fuentes enlazadas en esta guía, y revisada antes de publicarse.',
    madeByAi: 'Escrito por IA, o con plantillas asistidas por IA, con datos de CBP y fuentes registradas, y publicado sin revisión humana individual.',
    howMade: 'Cómo se hacen las guías',
    medicalTitle: 'Información de viaje, no consejo médico',
    medicalBody: 'BorderPulse no examina, califica ni recomienda ninguna clínica, dentista, médico o farmacia, y los negocios mencionados o anunciados aquí son independientes. Revisa la cédula del proveedor, habla con tu propio médico antes de un tratamiento y consulta las reglas oficiales para traer medicamentos.',
    terms: 'Términos de uso',
    related: 'Guías relacionadas',
  },
};

function formatDate(iso, lang) {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const locale = lang === 'es' ? 'es-MX' : 'en-US';
  return dt.toLocaleDateString(locale, { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
}

function findTwin(post, allPosts) {
  if (!post.frontmatter.translationKey) return null;
  const otherLang = post.frontmatter.lang === 'es' ? 'en' : 'es';
  return allPosts.find(
    (p) =>
      p.frontmatter.translationKey === post.frontmatter.translationKey &&
      p.frontmatter.lang === otherLang,
  );
}

function findRelated(post, sameLangPosts, limit = 3) {
  const tags = new Set((post.frontmatter.tags || []).map((tag) => String(tag).toLowerCase()));
  const pillar = post.frontmatter.pillar;
  return sameLangPosts
    .filter((candidate) => candidate.slug !== post.slug)
    .map((candidate) => {
      const cTags = candidate.frontmatter.tags || [];
      let score = candidate.frontmatter.pillar === pillar ? 3 : 0;
      for (const tag of cTags) {
        if (tags.has(String(tag).toLowerCase())) score += 2;
      }
      return { candidate, score };
    })
    .sort((a, b) => b.score - a.score || (b.candidate.frontmatter.date || '').localeCompare(a.candidate.frontmatter.date || ''))
    .slice(0, limit)
    .map((entry) => entry.candidate);
}

// Removes the offscreen prerendered fallback article only after the lazy MDX
// body commits cleanly, so hydrated pages keep a single <h1> while chunk load
// failures still fall back to the prerendered article.
function ClearPrerenderArticle() {
  useEffect(() => {
    document.querySelector('article[data-prerender="blog-post"]')?.remove();
  }, []);
  return null;
}

export default function BlogPost() {
  const { slug } = useParams();
  const post = getPost(slug);
  const [copyStatus, setCopyStatus] = useState('');

  useEffect(() => setCopyStatus(''), [slug]);

  useEffect(() => {
    if (!post) return;
    const fm = post.frontmatter;
    // Same rule as blogPostTitle in src/lib/searchSnippet.js, inlined so the
    // guide route does not pull in an extra chunk: suffix only if it fits 60.
    const title = [...`${fm.title} | BorderPulse`].length <= 60 ? `${fm.title} | BorderPulse` : fm.title;
    const desc = fm.description || fm.title;
    const url = `https://borderpulse.com/blog/${slug}/`;
    const imagePath = fm.ogImage || fm.hero;
    const ogImg = imagePath ? `https://borderpulse.com${imagePath}` : undefined;
    const publishedPosts = [...listPosts({ lang: 'en' }), ...listPosts({ lang: 'es' })]
      .map((p) => ({ ...p.frontmatter, slug: p.slug }));
    const hreflangs = blogHreflangs({ ...fm, slug }, publishedPosts);
    updatePageMeta({ title, description: desc, ogTitle: title, ogDescription: desc, ogUrl: url, ogImage: ogImg, canonical: url, lang: fm.lang || 'en', hreflangs });
    return () => resetPageMeta();
  }, [post, slug]);

  if (!post) return <Navigate to="/blog/" replace />;
  const fm = post.frontmatter;
  const lang = fm.lang || 'en';
  const t = STRINGS[lang] || STRINGS.en;
  const author = getAuthor(fm.author);
  const Body = postBody(slug);

  // Find translation twin and related same-language guides
  const enPosts = listPosts({ lang: 'en' });
  const esPosts = listPosts({ lang: 'es' });
  const allPosts = [...enPosts, ...esPosts];
  const sameLangPosts = lang === 'es' ? esPosts : enPosts;
  const twin = findTwin(post, allPosts);
  const related = findRelated(post, sameLangPosts, 3);
  const twinLangLabel = twin?.frontmatter.lang === 'es' ? 'Español' : 'English';
  const guideUrl = `https://borderpulse.com/blog/${slug}/`;
  const whatsappUrl = `${guideUrl}?utm_source=whatsapp&utm_medium=share&utm_campaign=guide`;
  const copyUrl = `${guideUrl}?utm_source=copy&utm_medium=share&utm_campaign=guide`;
  const shareText = lang === 'es'
    ? `Lee esta guía de BorderPulse: ${fm.title}`
    : `Read this BorderPulse guide: ${fm.title}`;
  const copyGuideLink = async () => {
    try {
      await navigator.clipboard.writeText(copyUrl);
      setCopyStatus(t.copied);
      track('blog-share', { slug, method: 'copy' });
    } catch {
      setCopyStatus(t.copyFailed);
    }
  };

  return (
    <article className="p-3 sm:p-4 lg:p-6 max-w-[760px] mx-auto" lang={lang}>
      <div className="mb-4">
        <Button asChild variant="ghost" size="sm" className="gap-1 min-h-11 -ml-2">
          <Link to="/blog/">
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="text-xs">{t.allPosts}</span>
          </Link>
        </Button>
      </div>

      <header className="mb-6">
        <div className="flex items-center gap-2 text-xs uppercase tracking-wide text-emerald-700 dark:text-emerald-400 font-semibold">
          <span>{pillarLabel(fm.pillar, lang)}</span>
          <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-gray-800 text-slate-600 dark:text-slate-300 text-[10px] font-medium tracking-normal">
            {lang.toUpperCase()}
          </span>
        </div>
        <h1 className="mt-1 text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white leading-tight">
          {fm.title}
        </h1>
        <p className="mt-3 text-base text-slate-600 dark:text-slate-300">{fm.description}</p>
        <p className="mt-4 text-xs text-slate-500">
          {t.by} {author.name} · {formatDate(fm.date, lang)}
          {fm.updated && fm.updated !== fm.date ? ` · ${t.updated} ${formatDate(fm.updated, lang)}` : ''}
        </p>
        {twin && (
          <p className="mt-2 text-xs text-slate-500">
            {t.alsoIn}{' '}
            <Link to={`/blog/${twin.slug}/`} className="text-emerald-700 dark:text-emerald-400 underline">
              {twinLangLabel}
            </Link>
          </p>
        )}
      </header>

      <div className="prose prose-slate dark:prose-invert max-w-none prose-headings:scroll-mt-20 prose-a:text-emerald-700 dark:prose-a:text-emerald-400 prose-a:underline">
        <LangContext.Provider value={lang}>
          <MDXProvider components={mdxComponents}>
            {/* The header above renders at once; the body is this guide's own chunk. */}
            <Suspense fallback={<p className="text-sm text-slate-500">{lang === 'es' ? 'Cargando la guía…' : 'Loading the guide…'}</p>}>
              {Body && <Body />}
              <ClearPrerenderArticle />
            </Suspense>
          </MDXProvider>
        </LangContext.Provider>
      </div>
      {isMedicalGuide(fm.tags) && (
        <aside aria-label={t.medicalTitle} className="mt-8 rounded-xl border border-amber-300 bg-amber-50/70 p-4 text-sm text-slate-800 dark:border-amber-800 dark:bg-amber-950/20 dark:text-slate-200 sm:p-5">
          <p className="font-semibold text-slate-900 dark:text-white">{t.medicalTitle}</p>
          <p className="mt-1">
            {t.medicalBody}{' '}
            <Link to={lang === 'es' ? '/terminos/#medical' : '/terms/#medical'} className="underline">{t.terms}</Link>
          </p>
        </aside>
      )}
      <section className="mt-8 rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 dark:border-emerald-900 dark:bg-emerald-950/20 sm:p-5" aria-label={t.crossingSoon}>
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">{t.crossingSoon}</h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{t.nextStep}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Link to={lang === 'es' ? '/es/' : '/'} onClick={() => track('blog-to-waits', { slug })} className="inline-flex min-h-11 items-center gap-2 rounded-md bg-emerald-700 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-800">
            {t.currentWaits}<ArrowRight aria-hidden="true" className="h-4 w-4" />
          </Link>
          <a href={`https://wa.me/?text=${encodeURIComponent(`${shareText}\n${whatsappUrl}`)}`} target="_blank" rel="noopener noreferrer" onClick={() => track('blog-share', { slug, method: 'whatsapp' })} className="inline-flex min-h-11 items-center gap-2 rounded-md border border-emerald-700 px-3 py-2 text-sm font-medium text-emerald-800 hover:bg-emerald-100 dark:text-emerald-300 dark:hover:bg-emerald-950/40">
            <MessageCircle aria-hidden="true" className="h-4 w-4" />WhatsApp
          </a>
          <button type="button" onClick={copyGuideLink} className="inline-flex min-h-11 items-center gap-2 rounded-md border border-slate-300 px-3 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50 dark:border-gray-600 dark:text-slate-200 dark:hover:bg-gray-800">
            <Copy aria-hidden="true" className="h-4 w-4" />{t.copyLink}
          </button>
        </div>
        {copyStatus && <p className="mt-2 text-xs text-slate-600 dark:text-slate-300" role="status">{copyStatus}</p>}
      </section>
      {!fm.inArticleAd && !clinicPages.has(slug) && <AdsterraBanner label={lang === 'es' ? 'Publicidad' : 'Advertisement'} language={lang} slot="guide-native" />}
      {related.length > 0 && (
        <section className="mt-8" aria-labelledby="related-guides">
          <h2 id="related-guides" className="text-base font-semibold text-slate-900 dark:text-white">
            {t.related}
          </h2>
          <ul className="mt-3 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white dark:divide-gray-800 dark:border-gray-800 dark:bg-slate-900/60">
            {related.map((item) => (
              <li key={item.slug}>
                <Link
                  to={`/blog/${item.slug}/`}
                  onClick={() => track('guide-open', { slug: item.slug, source: 'blog-related' })}
                  className="block p-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/60"
                >
                  <span className="block text-[11px] font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">
                    {pillarLabel(item.frontmatter.pillar, lang)}
                  </span>
                  <span className="mt-0.5 block text-sm font-semibold text-slate-900 dark:text-white">
                    {item.frontmatter.relatedCard?.title ?? item.frontmatter.title}
                  </span>
                  {item.frontmatter.description && (
                    <span className="mt-1 block text-xs text-slate-600 dark:text-slate-300 line-clamp-2">
                      {item.frontmatter.relatedCard?.description ?? item.frontmatter.description}
                    </span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      <footer className="mt-10 border-t border-slate-200 dark:border-gray-800 pt-4 text-xs text-slate-500">
        {t.footer}{' '}
        <a
          href="https://www.cbp.gov/"
          target="_blank"
          rel="noopener noreferrer"
          className="underline"
        >
          cbp.gov
        </a>{' '}
        {t.and}{' '}
        <a
          href="https://travel.state.gov/"
          target="_blank"
          rel="noopener noreferrer"
          className="underline"
        >
          travel.state.gov
        </a>{' '}
        {t.beforeTravel}
        <p className="mt-2">
          {author.type === 'Organization' ? t.madeByAi : t.madeByPerson}{' '}
          <Link to={lang === 'es' ? '/avisos/#how-guides-are-made' : '/disclosures/#how-guides-are-made'} className="underline">{t.howMade}</Link>
        </p>
      </footer>
    </article>
  );
}
