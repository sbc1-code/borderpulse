import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Star } from 'lucide-react';
import AnswerCard from '@/components/crossing/AnswerCard';
import CrossingRow from '@/components/dashboard/CrossingRow';
import { withLane } from '@/lib/laneContext';
import { track } from '@/lib/analytics';

// Home, for someone who has saved a crossing: their answer first, in the lane
// they last chose, with any other saved crossings one row below.
export default function MyCrossingHero({
  crossing, slug, others = [], lane, language = 'en', crossingBase = '/crossing',
  snapshotAt, sourceUrl, onLaneChange, onToggleSaved,
}) {
  const es = language === 'es';
  const [aggregate, setAggregate] = useState(null);

  // One small request, for this crossing only: the "usual day" comparison.
  useEffect(() => {
    let cancelled = false;
    setAggregate(null);
    fetch(`/data/aggregates/${slug}.json`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => { if (!cancelled) setAggregate(data); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [slug]);

  const href = withLane(`${crossingBase}/${slug}/`, lane);
  return (
    <section id="my-crossing" data-testid="my-crossing" aria-label={es ? 'Mi cruce' : 'My crossing'} className="scroll-mt-20">
      <div className="mb-1.5 flex items-center justify-between gap-3">
        <h2 className="flex min-w-0 items-center gap-1.5 text-base font-extrabold tracking-tight text-slate-900 dark:text-white">
          <Star aria-hidden="true" className="h-4 w-4 shrink-0 fill-amber-400 text-amber-500" />
          <span className="truncate">{es ? 'Mi cruce' : 'My crossing'}: {crossing.name}</span>
        </h2>
        <Link
          to={href}
          onClick={() => track('my-crossing-open', { slug, source: 'home' })}
          className="inline-flex min-h-11 shrink-0 items-center text-sm font-semibold text-emerald-800 hover:underline dark:text-emerald-300"
        >
          {es ? 'Abrir' : 'Open'}
          <ChevronRight aria-hidden="true" className="h-4 w-4" />
        </Link>
      </div>
      <AnswerCard
        crossing={crossing}
        slug={slug}
        language={language}
        lane={lane}
        onLaneChange={onLaneChange}
        snapshotAt={snapshotAt}
        aggregate={aggregate}
        sourceUrl={sourceUrl}
      />
      {others.length > 0 && (
        <ul className="mt-2 rounded-2xl border border-slate-200 bg-white px-4 dark:border-slate-700 dark:bg-slate-900">
          {others.map((other) => (
            <CrossingRow
              key={other.slug}
              crossing={other.crossing}
              slug={other.slug}
              lane={lane}
              language={language}
              crossingBase={crossingBase}
              saved
              onToggleSaved={onToggleSaved}
              source="saved"
              note={es ? 'También guardado' : 'Also saved'}
            />
          ))}
        </ul>
      )}
    </section>
  );
}
