import { useContext } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ExternalLink, MessageCircle, MapPin } from 'lucide-react';
import { LangContext } from '@/lib/LangContext';
import { track } from '@/lib/analytics';
import { useCardView, waLabel } from '@/components/sponsors/SponsoredCard';
import {
  CITY_SPLIT_GUIDES, categoryById, cityById, sponsorUrl, sponsorsByCityForGuide, whatsappUrl,
} from '@/lib/sponsors';

// One labeled block for a guide read by people crossing at several cities
// (CITY_SPLIT_GUIDES). Each clinic sits under its own city, in its own colors
// and typeface, so readers pick the one for the crossing they use. Same label,
// disclosure, view and click events as a single sponsor card.
export default function SponsorsByCity() {
  const lang = useContext(LangContext) === 'es' ? 'es' : 'en';
  const es = lang === 'es';
  const { slug } = useParams();
  const sponsors = sponsorsByCityForGuide(slug);
  if (!sponsors.length) return null;
  const category = categoryById(CITY_SPLIT_GUIDES[slug].category);
  const placement = `guide-${slug}`;
  return (
    <aside
      className="not-prose my-6 rounded-2xl border border-slate-300 bg-white p-3 shadow-sm dark:border-gray-700 dark:bg-gray-900 sm:p-4"
      aria-label={es ? 'Anuncios patrocinados por ciudad' : 'Sponsored listings by city'}
      data-sponsor-group=""
    >
      <p className="px-1 text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
        {es ? 'Patrocinado' : 'Sponsored'} · {es ? `${category.es}s por ciudad` : `${category.en}s by city`}
      </p>
      <div className="mt-2 grid gap-3 sm:grid-cols-2">
        {sponsors.map(s => <CityClinic key={s.id} sponsor={s} placement={placement} lang={lang} />)}
      </div>
      <p className="mt-3 px-1 text-xs text-slate-600 dark:text-slate-400">
        {es ? 'Espacios patrocinados. BorderPulse no ha evaluado la atención de estos negocios.' : 'Sponsored placements. BorderPulse has not evaluated these businesses’ care.'}
        {' '}
        <Link to={es ? '/anunciate/' : '/feature-your-business/'} className="underline hover:text-slate-900 dark:hover:text-white">
          {es ? 'Anuncia tu negocio' : 'Feature your business'}
        </Link>
        {' · '}
        <Link to={es ? '/avisos/#sponsored' : '/disclosures/#sponsored'} className="underline hover:text-slate-900 dark:hover:text-white">
          {es ? 'Cómo funcionan los patrocinios' : 'How sponsorships work'}
        </Link>
      </p>
    </aside>
  );
}

function CityClinic({ sponsor, placement, lang }) {
  const ref = useCardView(sponsor, placement);
  const es = lang === 'es';
  const b = sponsor.brand || {};
  const city = cityById(sponsor.city);
  const log = action => track('sponsor-click', { sponsor: sponsor.id, placement, action });
  const wa = whatsappUrl(sponsor, lang);
  const thumb = b.photo || b.banner;
  const display = b.font ? { fontFamily: `'${b.font}', ui-sans-serif, system-ui, sans-serif`, fontWeight: b.weight || 800 } : undefined;
  const vars = {
    '--sp-ink': b.ink || '#0f172a', '--sp-paper': b.paper || '#ffffff',
    '--sp-accent': b.accent || '#a7f3d0', '--sp-muted': b.muted || b.ink || '#334155',
  };
  return (
    <div
      ref={ref}
      style={vars}
      data-sponsor={sponsor.id}
      className="flex flex-col overflow-hidden rounded-xl border-2 border-[var(--sp-ink)] bg-[var(--sp-paper)] text-[var(--sp-ink)] dark:border-[var(--sp-accent)] dark:bg-[var(--sp-ink)] dark:text-[var(--sp-paper)]"
    >
      <p className="flex items-center gap-1.5 bg-[var(--sp-accent)] px-3 py-2 text-sm font-semibold text-black">
        <MapPin aria-hidden="true" className="h-4 w-4" />
        {es ? 'Si cruzas a' : 'Crossing to'} {city?.name || sponsor.city}
        <span className="font-normal">· {es ? 'desde' : 'from'} {city?.from?.[lang]}</span>
      </p>
      <div className="flex flex-1 flex-col p-3">
        <div className="flex items-center gap-3">
          {thumb && (
            <img
              src={thumb}
              alt={(b.photo ? b.photoAlt?.[lang] : b.bannerAlt?.[lang]) || sponsor.name}
              width="48"
              height="48"
              loading="lazy"
              decoding="async"
              className={`h-12 w-12 shrink-0 object-cover ring-2 ring-[var(--sp-accent)] ${b.photo ? 'rounded-full' : 'rounded-lg'}`}
            />
          )}
          <div className="min-w-0">
            <p className="text-lg leading-tight tracking-[-0.02em]" style={display}>{sponsor.name}</p>
            {b.headline?.[lang] && <p className="mt-0.5 text-sm leading-snug text-[var(--sp-muted)] dark:text-slate-300">{b.headline[lang]}</p>}
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {wa && (
            <a
              href={wa}
              target="_blank"
              rel="sponsored noopener"
              onClick={() => log('whatsapp')}
              aria-label={`WhatsApp: ${sponsor.name}`}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-full border-2 border-[var(--sp-ink)] bg-[var(--sp-ink)] px-4 py-2 text-sm font-semibold text-[var(--sp-paper)] hover:opacity-90 dark:border-[var(--sp-paper)] dark:bg-[var(--sp-paper)] dark:text-[var(--sp-ink)]"
            >
              <MessageCircle aria-hidden="true" className="h-4 w-4" />{waLabel(sponsor, lang)}
            </a>
          )}
          <a
            href={sponsorUrl(sponsor, placement)}
            target="_blank"
            rel="sponsored noopener"
            onClick={() => log('site')}
            aria-label={`${es ? 'Ver sitio' : 'Visit site'}: ${sponsor.name}`}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-full border-2 border-[var(--sp-ink)] px-4 py-2 text-sm font-semibold hover:opacity-90 dark:border-[var(--sp-paper)]"
          >
            {es ? 'Ver sitio' : 'Visit site'}<ExternalLink aria-hidden="true" className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </div>
  );
}
