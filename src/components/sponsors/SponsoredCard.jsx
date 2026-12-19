import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, MessageCircle, MapPin } from 'lucide-react';
import { sponsorUrl, whatsappUrl, cityById, categoryById, offerFor } from '@/lib/sponsors';
import { track } from '@/lib/analytics';

// A labeled paid placement. Clicks log `sponsor-click` (sponsor id, placement,
// action) so each sponsor gets a monthly count. A card at least half on screen
// logs `sponsor-view` once per page view, so a report can show a tap rate.
// No free text is sent.

// Once per mounted card and placement: a route change to another page counts again.
export function useCardView(sponsor, placement) {
  const ref = useRef(null);
  useEffect(() => {
    if (!ref.current || !window.IntersectionObserver) return undefined;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      track('sponsor-view', { sponsor: sponsor.id, placement });
    }, { threshold: 0.5 });
    io.observe(ref.current);
    return () => io.disconnect();
  }, [sponsor, placement]);
  return ref;
}

export const waLabel = (sponsor, lang) => sponsor.cta?.[lang] || (lang === 'es' ? 'Escribir por WhatsApp' : 'Message on WhatsApp');
export default function SponsoredCard({ sponsor, placement, language = 'en' }) {
  if (!sponsor) return null;
  if (sponsor.brand) return <BrandedSponsoredCard sponsor={sponsor} placement={placement} language={language} />;
  return <PlainSponsoredCard sponsor={sponsor} placement={placement} language={language} />;
}

function PlainSponsoredCard({ sponsor, placement, language }) {
  const ref = useCardView(sponsor, placement);
  const es = language === 'es';
  const lang = es ? 'es' : 'en';
  const log = action => track('sponsor-click', { sponsor: sponsor.id, placement, action });
  const city = cityById(sponsor.city)?.name || sponsor.city;
  const category = categoryById(sponsor.category)?.[lang] || '';
  const services = sponsor.services?.[lang] || [];
  const offer = offerFor(sponsor);
  const wa = whatsappUrl(sponsor, language);
  return (
    <aside
      ref={ref}
      className="not-prose my-6 overflow-hidden rounded-xl border border-emerald-300 bg-emerald-50/60 shadow-sm dark:border-emerald-800 dark:bg-emerald-950/20"
      aria-label={es ? 'Anuncio patrocinado' : 'Sponsored listing'}
      data-sponsor={sponsor.id}
    >
      <div className="border-l-4 border-emerald-600 p-4 sm:p-5">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
          {es ? 'Patrocinado' : 'Sponsored'} · {category}
        </p>
        <p className="mt-1 text-lg font-bold leading-snug text-slate-950 dark:text-white">{sponsor.name}</p>
        <p className="mt-0.5 flex items-center gap-1 text-sm text-slate-700 dark:text-slate-300">
          <MapPin aria-hidden="true" className="h-3.5 w-3.5" />{city}
        </p>

        {services.length > 0 && (
          <div className="mt-3">
            <p className="text-xs text-slate-600 dark:text-slate-400">{es ? 'Servicios que anuncia el negocio:' : 'Services the business lists:'}</p>
            <ul className="mt-1.5 flex flex-wrap gap-1.5">
              {services.map(s => (
                <li key={s} className="rounded-full border border-emerald-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-800 dark:border-emerald-900 dark:bg-gray-900 dark:text-slate-100">{s}</li>
              ))}
            </ul>
          </div>
        )}

        {offer && (
          <p className="mt-3 text-sm font-medium text-slate-900 dark:text-white">{offer[lang]}</p>
        )}

        <div className="mt-4 flex flex-wrap gap-2">
          {wa && (
            <a
              href={wa}
              target="_blank"
              rel="sponsored noopener"
              onClick={() => log('whatsapp')}
              aria-label={`WhatsApp: ${sponsor.name}`}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-md bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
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
            className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50 dark:border-gray-700 dark:bg-gray-900 dark:text-slate-100 dark:hover:bg-gray-800"
          >
            {es ? 'Ver sitio' : 'Visit site'}<ExternalLink aria-hidden="true" className="h-3.5 w-3.5" />
          </a>
        </div>

        <p className="mt-3 text-xs text-slate-600 dark:text-slate-400">
          {es ? 'Espacio patrocinado. BorderPulse no ha evaluado la atención de este negocio.' : 'Sponsored placement. BorderPulse has not evaluated this business’s care.'}
          {' '}
          <Link to={es ? '/anunciate/' : '/feature-your-business/'} className="underline hover:text-slate-900 dark:hover:text-white">
            {es ? 'Anuncia tu negocio' : 'Feature your business'}
          </Link>
          {' · '}
          <Link to={es ? '/avisos/#sponsored' : '/disclosures/#sponsored'} className="underline hover:text-slate-900 dark:hover:text-white">
            {es ? 'Cómo funcionan los patrocinios' : 'How sponsorships work'}
          </Link>
        </p>
      </div>
    </aside>
  );
}

// The same placement in the sponsor's own look (`brand` in src/lib/sponsors.js):
// its colors, typeface, photo and pill buttons, so it stands apart from BorderPulse's
// own cards. The label, links, tracking and disclosure stay identical.
function BrandedSponsoredCard({ sponsor, placement, language }) {
  const ref = useCardView(sponsor, placement);
  const es = language === 'es';
  const lang = es ? 'es' : 'en';
  const b = sponsor.brand;
  const log = action => track('sponsor-click', { sponsor: sponsor.id, placement, action });
  const city = cityById(sponsor.city)?.name || sponsor.city;
  const category = categoryById(sponsor.category)?.[lang] || '';
  const services = sponsor.services?.[lang] || [];
  const offer = offerFor(sponsor);
  const wa = whatsappUrl(sponsor, language);
  const display = b.font ? { fontFamily: `'${b.font}', ui-sans-serif, system-ui, sans-serif`, fontWeight: b.weight || 800 } : undefined;
  // Light: the clinic's white page with black ink. Dark: inverted, as a black card.
  const vars = {
    '--sp-ink': b.ink, '--sp-paper': b.paper, '--sp-accent': b.accent, '--sp-muted': b.muted || b.ink,
  };
  return (
    <aside
      ref={ref}
      style={vars}
      className="not-prose my-6 overflow-hidden rounded-[24px] border-2 border-[var(--sp-ink)] bg-[var(--sp-paper)] text-[var(--sp-ink)] shadow-md dark:border-[var(--sp-accent)] dark:bg-[var(--sp-ink)] dark:text-[var(--sp-paper)]"
      aria-label={es ? 'Anuncio patrocinado' : 'Sponsored listing'}
      data-sponsor={sponsor.id}
      data-sponsor-brand=""
    >
      <p className="bg-[var(--sp-accent)] px-4 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-black sm:px-5">
        {es ? 'Patrocinado' : 'Sponsored'} · {category}
      </p>
      {b.banner && (
        <img
          src={b.banner}
          alt={b.bannerAlt?.[lang] || sponsor.name}
          width="960"
          height="400"
          loading="lazy"
          decoding="async"
          className="block aspect-[12/5] w-full object-cover"
        />
      )}
      <div className="p-4 sm:p-5">
        <div className="flex items-center gap-3">
          {b.photo && (
            <img
              src={b.photo}
              alt={b.photoAlt?.[lang] || sponsor.name}
              width="56"
              height="56"
              loading="lazy"
              decoding="async"
              className="h-14 w-14 shrink-0 rounded-full object-cover ring-2 ring-[var(--sp-accent)]"
            />
          )}
          <div className="min-w-0">
            <p className="text-[22px] leading-none tracking-[-0.02em]" style={display}>{sponsor.name}</p>
            <p className="mt-1.5 flex items-center gap-1 text-sm text-[var(--sp-muted)] dark:text-slate-300">
              <MapPin aria-hidden="true" className="h-3.5 w-3.5" />{city}
            </p>
          </div>
        </div>

        {b.headline?.[lang] && (
          <p className="mt-4 text-[26px] leading-[1.02] tracking-[-0.03em]" style={display}>{b.headline[lang]}</p>
        )}

        {services.length > 0 && (
          <div className="mt-3">
            <p className="text-xs text-[var(--sp-muted)] dark:text-slate-300">{es ? 'Servicios que anuncia el negocio:' : 'Services the business lists:'}</p>
            <ul className="mt-1.5 flex flex-wrap gap-1.5">
              {services.map(s => (
                <li key={s} className="rounded-full border border-[var(--sp-ink)] px-2.5 py-1 text-xs font-medium dark:border-[var(--sp-paper)]">{s}</li>
              ))}
            </ul>
          </div>
        )}

        {offer && (
          <p className="mt-3 rounded-lg bg-[var(--sp-accent)] px-3 py-2 text-sm font-medium text-black">{offer[lang]}</p>
        )}

        <div className="mt-4 flex flex-wrap gap-2">
          {wa && (
            <a
              href={wa}
              target="_blank"
              rel="sponsored noopener"
              onClick={() => log('whatsapp')}
              aria-label={`WhatsApp: ${sponsor.name}`}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-full border-2 border-[var(--sp-ink)] bg-[var(--sp-ink)] px-5 py-2 text-sm font-semibold text-[var(--sp-paper)] hover:opacity-90 dark:border-[var(--sp-paper)] dark:bg-[var(--sp-paper)] dark:text-[var(--sp-ink)]"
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
            className="inline-flex min-h-11 items-center gap-1.5 rounded-full border-2 border-[var(--sp-ink)] bg-[var(--sp-paper)] px-4 py-2 text-sm font-semibold text-[var(--sp-ink)] hover:opacity-90 dark:border-[var(--sp-paper)] dark:bg-transparent dark:text-[var(--sp-paper)]"
          >
            {es ? 'Ver sitio' : 'Visit site'}<ExternalLink aria-hidden="true" className="h-3.5 w-3.5" />
          </a>
        </div>

        <p className="mt-3 text-xs text-[var(--sp-muted)] dark:text-slate-300">
          {es ? 'Espacio patrocinado. BorderPulse no ha evaluado la atención de este negocio.' : 'Sponsored placement. BorderPulse has not evaluated this business’s care.'}
          {' '}
          <Link to={es ? '/anunciate/' : '/feature-your-business/'} className="underline">
            {es ? 'Anuncia tu negocio' : 'Feature your business'}
          </Link>
          {' · '}
          <Link to={es ? '/avisos/#sponsored' : '/disclosures/#sponsored'} className="underline">
            {es ? 'Cómo funcionan los patrocinios' : 'How sponsorships work'}
          </Link>
        </p>
      </div>
    </aside>
  );
}
