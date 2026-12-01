import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { updatePageMeta, resetPageMeta } from '@/lib/seo';
import { legalPage } from '@/lib/legalPages';

// Terms, disclosures and accessibility share one layout. The words live in
// src/lib/legalPages.js so the prerender writes the same text into the HTML.
export default function Legal({ page, lang = 'en' }) {
  const content = legalPage(page, lang);
  const es = content?.lang === 'es';

  useEffect(() => {
    if (!content) return undefined;
    const canonical = `https://borderpulse.com${content.path}`;
    updatePageMeta({
      title: content.title,
      description: content.description,
      ogTitle: content.title,
      ogDescription: content.description,
      ogUrl: canonical,
      canonical,
      lang: content.lang,
    });
    return () => resetPageMeta();
  }, [content?.path]);

  if (!content) return null;

  return (
    <div className="mx-auto max-w-[900px] p-4 sm:p-6">
      <div className="mb-5">
        <Link to={es ? '/es' : '/'} className="-ml-2 inline-flex min-h-11 items-center gap-1 rounded-md px-3 text-sm font-medium hover:bg-slate-100 dark:hover:bg-gray-800">
          <ArrowLeft className="h-3.5 w-3.5" />
          {es ? 'Todos los cruces' : 'All crossings'}
        </Link>
      </div>
      <header className="mb-6">
        <h1 className="text-2xl font-bold text-slate-950 dark:text-white sm:text-3xl">{content.h1}</h1>
        <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-400">{content.intro}</p>
      </header>

      <div className="space-y-4">
        {content.sections.map((section) => (
          <section key={section.id} id={section.id} className="scroll-mt-20 rounded-xl border border-slate-200 bg-white/80 p-4 dark:border-gray-700 dark:bg-gray-900/50 sm:p-5">
            <h2 className="font-semibold text-slate-900 dark:text-white">{section.heading}</h2>
            <div className="mt-3 space-y-3 text-sm leading-6 text-slate-700 dark:text-slate-300">
              {section.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
              {section.links?.length > 0 && (
                <p className="flex flex-wrap gap-x-4 gap-y-1">
                  {section.links.map((link) => (
                    <a key={link.href} href={link.href} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center text-emerald-700 underline dark:text-emerald-400">{link.label}</a>
                  ))}
                </p>
              )}
            </div>
          </section>
        ))}
      </div>

      <p className="mt-6 text-xs text-slate-500 dark:text-slate-400">{content.updated}</p>
    </div>
  );
}
