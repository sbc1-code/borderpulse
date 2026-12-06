import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { crossingFaq } from '@/lib/crossingFaq';

const LINK = 'font-medium text-emerald-800 underline underline-offset-2 dark:text-emerald-300';

// The visible crossing FAQ. Same questions and words as the page's FAQPage
// structured data (scripts/prerender.mjs), from src/lib/crossingFaq.js. Loaded
// on demand: it sits near the end of the page, and its answer text stays out
// of the crossing page's up-front JavaScript budget.
export default function CrossingFaq({ crossing, language, slug, aggregate, fetchedAt, pages }) {
  const faqs = crossingFaq(crossing, { lang: language, slug, aggregate, fetchedAt, pages });
  return faqs.map((f, i) => (
    <details key={i} className="group">
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 py-2 text-[15px] font-semibold text-slate-900 dark:text-white [&::-webkit-details-marker]:hidden">
        <h3 className="text-[15px] font-semibold">{f.q}</h3>
        <ChevronRight aria-hidden="true" className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-open:rotate-90" />
      </summary>
      <p className="pb-3 text-sm leading-6 text-slate-700 dark:text-slate-200">
        {f.a.map((part, j) => {
          if (typeof part === 'string') return part;
          return part.href.startsWith('#')
            ? <a key={j} href={part.href} className={LINK}>{part.text}</a>
            : <Link key={j} to={part.href} className={LINK}>{part.text}</Link>;
        })}
      </p>
    </details>
  ));
}
