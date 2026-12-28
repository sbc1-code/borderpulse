import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Check, FileText, Mail } from 'lucide-react';
import { updatePageMeta, resetPageMeta } from '@/lib/seo';
import { track } from '@/lib/analytics';
import { CITIES, CATEGORIES, checkoutFor, LISTING_PRICE_USD, slotTaken } from '@/lib/sponsors';
import { AUDIENCE, MEDIA_KIT_PATHS, OFFER, SPONSOR_EMAIL } from '@/lib/audience';

const COPY = {
  en: {
    title: 'Feature your business | BorderPulse',
    desc: 'A labeled spot on BorderPulse crossing pages for one business per category in each border city. $99 a month.',
    back: 'All crossings',
    h1: 'Put your business in front of people crossing the border',
    lead: 'BorderPulse shows official CBP wait times for the U.S.-Mexico border in English and Spanish. People check it right before they cross. A sponsored listing puts your business on your city’s crossing pages, right where people read the wait times.',
    ask: 'Questions before you buy? Email',
    kit: 'One-page media kit',
    getTitle: 'What you get',
    price: `$${LISTING_PRICE_USD} a month`,
    priceNote: 'Billed monthly through Stripe. Cancel any time.',
    pickTitle: 'Pick your city and category',
    available: 'Available',
    taken: 'Taken',
    stepsTitle: 'How it works',
    steps: [
      'Pick an open spot and pay through Stripe. You enter your business name, website or Instagram, and WhatsApp.',
      'We review the listing. If it is not approved, the payment is refunded.',
      'We email you before it goes live.',
      'To cancel, email us. Your card stays up through the month you paid for.',
    ],
    rulesTitle: 'The rules',
    rulesMore: 'How sponsorships work',
    exampleTitle: 'Example sponsored listing',
    exampleLabel: 'Sponsored · Your category',
    exampleName: 'Your business name',
    exampleCity: 'Your city',
    exampleActions: ['Message on WhatsApp', 'Visit site'],
    exampleNote: 'Contact buttons are inactive in this example.',
    questionsTitle: 'Questions',
    questions: 'Want your city’s numbers, or a spot for a city or category that is not listed? Email',
  },
  es: {
    title: 'Anuncia tu negocio | BorderPulse',
    desc: 'Un espacio patrocinado en las páginas de cruces de BorderPulse para un negocio por categoría en cada ciudad fronteriza. $99 dólares al mes.',
    back: 'Todos los cruces',
    h1: 'Pon tu negocio frente a quienes cruzan la frontera',
    lead: 'BorderPulse muestra los tiempos de espera oficiales de CBP en la frontera entre EE. UU. y México, en inglés y español. La gente lo revisa justo antes de cruzar. Un anuncio patrocinado pone tu negocio en las páginas de los cruces de tu ciudad, justo donde la gente lee los tiempos de espera.',
    ask: '¿Dudas antes de comprar? Escribe a',
    kit: 'Kit de medios de una página',
    getTitle: 'Qué incluye',
    price: `$${LISTING_PRICE_USD} dólares al mes`,
    priceNote: 'Cobro mensual con Stripe. Cancela cuando quieras.',
    pickTitle: 'Elige tu ciudad y categoría',
    available: 'Disponible',
    taken: 'Ocupado',
    stepsTitle: 'Cómo funciona',
    steps: [
      'Elige un espacio libre y paga con Stripe. Ahí escribes el nombre de tu negocio, tu sitio o Instagram y tu WhatsApp.',
      'Revisamos el anuncio. Si no se aprueba, se reembolsa el pago.',
      'Te escribimos por correo antes de publicarlo.',
      'Para cancelar, escríbenos. Tu tarjeta sigue publicada hasta el fin del mes que pagaste.',
    ],
    rulesTitle: 'Las reglas',
    rulesMore: 'Cómo funcionan los patrocinios',
    exampleTitle: 'Ejemplo de anuncio patrocinado',
    exampleLabel: 'Patrocinado · Tu categoría',
    exampleName: 'Nombre de tu negocio',
    exampleCity: 'Tu ciudad',
    exampleActions: ['Escribir por WhatsApp', 'Ver sitio'],
    exampleNote: 'Los botones de contacto están desactivados en este ejemplo.',
    questionsTitle: 'Preguntas',
    questions: '¿Quieres las cifras de tu ciudad, o un espacio para una ciudad o categoría que no aparece? Escribe a',
  },
};

function checkoutHref(slot) {
  const u = new URL(checkoutFor(slot));
  u.searchParams.set('client_reference_id', slot);
  return u.toString();
}

export default function FeatureBusiness({ lang = 'en' }) {
  const es = lang === 'es';
  const t = COPY[es ? 'es' : 'en'];
  const a = AUDIENCE[es ? 'es' : 'en'];
  const o = OFFER[es ? 'es' : 'en'];
  const kitPath = MEDIA_KIT_PATHS[es ? 'es' : 'en'];
  const mailto = `mailto:${SPONSOR_EMAIL}`;

  useEffect(() => {
    const canonical = `https://borderpulse.com/${es ? 'anunciate' : 'feature-your-business'}/`;
    updatePageMeta({ title: t.title, description: t.desc, ogTitle: t.title, ogDescription: t.desc, ogUrl: canonical, canonical, lang: es ? 'es' : 'en' });
    return () => resetPageMeta();
  }, [es, t]);

  const section = 'rounded-xl border border-slate-200 bg-white/80 p-4 dark:border-gray-700 dark:bg-gray-900/50 sm:p-5';

  return (
    <div className="mx-auto max-w-[900px] p-4 sm:p-6">
      <div className="mb-5">
        <Link to={es ? '/es/' : '/'} className="-ml-2 inline-flex min-h-11 items-center gap-1 rounded-md px-3 text-sm font-medium hover:bg-slate-100 dark:hover:bg-gray-800">
          <ArrowLeft className="h-3.5 w-3.5" />{t.back}
        </Link>
      </div>

      <header className="mb-6">
        <h1 className="text-2xl font-bold text-slate-950 dark:text-white sm:text-3xl">{t.h1}</h1>
        <p className="mt-3 text-base leading-6 text-slate-700 dark:text-slate-300">{t.lead}</p>
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
          <p className="text-slate-700 dark:text-slate-300">
            {t.ask}{' '}
            <a href={mailto} onClick={() => track('sponsor-contact', { method: 'email', source: 'advertise' })} className="font-medium text-emerald-800 underline dark:text-emerald-300">{SPONSOR_EMAIL}</a>
          </p>
          {/* A plain link: the media kit is a static page, outside the app's routes. */}
          <a href={kitPath} onClick={() => track('sponsor-contact', { method: 'media-kit', source: 'advertise' })} className="inline-flex min-h-11 items-center gap-1.5 font-medium text-emerald-800 underline dark:text-emerald-300">
            <FileText aria-hidden="true" className="h-4 w-4" />{t.kit}
          </a>
        </div>
      </header>

      <div className="space-y-4">
        <section className={section} aria-labelledby="audience">
          <h2 id="audience" className="font-semibold text-slate-900 dark:text-white">{a.title}</h2>
          <dl className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {a.stats.map(stat => (
              <div key={stat.label} className="flex flex-col rounded-lg bg-slate-50 p-3 dark:bg-gray-800/60">
                <dt className="text-xs leading-5 text-slate-600 dark:text-slate-400">{stat.label}</dt>
                <dd className="order-first text-xl min-[360px]:text-2xl font-bold tabular-nums text-slate-950 dark:text-white">{stat.value}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-sm text-slate-700 dark:text-slate-300">{a.growth}</p>
          <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">{a.split}</p>
          <p className="mt-1 text-xs leading-5 text-slate-600 dark:text-slate-400">{a.note}</p>
        </section>

        <section className={section}>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-semibold text-slate-900 dark:text-white">{t.getTitle}</h2>
            <p className="text-lg font-bold text-slate-950 dark:text-white">{t.price}</p>
          </div>
          <ul className="mt-3 space-y-2 text-sm leading-6 text-slate-700 dark:text-slate-300">
            {o.get.map(item => (
              <li key={item} className="flex gap-2"><Check aria-hidden="true" className="mt-1 h-4 w-4 shrink-0 text-emerald-700" />{item}</li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-slate-600 dark:text-slate-400">{t.priceNote}</p>
        </section>

        <section className={section} aria-labelledby="pick-slot">
          <h2 id="pick-slot" className="font-semibold text-slate-900 dark:text-white">{t.pickTitle}</h2>
          <div className="mt-3 space-y-4">
            {CITIES.map(city => (
              <div key={city.id}>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  <Link to={`/${es ? 'ciudad' : 'city'}/${city.id}/`} className="underline">{city.name}</Link>
                </h3>
                <ul className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {CATEGORIES.map(cat => {
                    const slot = `${city.id}-${cat.id}`;
                    const label = cat[es ? 'es' : 'en'];
                    if (slotTaken(city.id, cat.id)) {
                      return (
                        <li key={slot} className="flex min-h-11 items-center justify-between rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-600 dark:border-gray-800 dark:bg-gray-900 dark:text-slate-400">
                          <span>{label}</span><span className="text-xs">{t.taken}</span>
                        </li>
                      );
                    }
                    return (
                      <li key={slot}>
                        <a
                          href={checkoutHref(slot)}
                          onClick={() => track('sponsor-checkout', { slot })}
                          aria-label={`${label}, ${city.name}: ${t.available}`}
                          className="flex min-h-11 items-center justify-between rounded-md border border-emerald-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 hover:bg-emerald-50 dark:border-emerald-800 dark:bg-gray-900 dark:text-white dark:hover:bg-emerald-950/40"
                        >
                          <span>{label}</span><span className="text-xs text-emerald-800 dark:text-emerald-300">{t.available}</span>
                        </a>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        </section>

        <section className={section}>
          <h2 className="font-semibold text-slate-900 dark:text-white">{t.stepsTitle}</h2>
          <ol className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 text-slate-700 dark:text-slate-300">
            {t.steps.map(s => <li key={s}>{s}</li>)}
          </ol>
        </section>

        <section className={section}>
          <h2 className="font-semibold text-slate-900 dark:text-white">{t.rulesTitle}</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 text-slate-700 dark:text-slate-300">
            {o.rules.map(r => <li key={r}>{r}</li>)}
          </ul>
          <p className="mt-3 text-sm">
            <Link to={es ? '/avisos/#sponsored' : '/disclosures/#sponsored'} className="font-medium text-emerald-800 underline dark:text-emerald-300">{t.rulesMore}</Link>
          </p>
        </section>

        <section aria-labelledby="example">
          <h2 id="example" className="font-semibold text-slate-900 dark:text-white">{t.exampleTitle}</h2>
          <div className="my-6 rounded-xl border border-l-4 border-emerald-300 border-l-emerald-600 bg-emerald-50/60 p-4 shadow-sm dark:border-emerald-800 dark:bg-emerald-950/20 sm:p-5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">{t.exampleLabel}</p>
            <p className="mt-1 text-lg font-bold">{t.exampleName}</p>
            <p className="text-sm">{t.exampleCity}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {t.exampleActions.map(label => (
                <button key={label} type="button" disabled className="min-h-11 rounded-md border border-slate-300 px-3 py-2 text-sm dark:border-gray-700">{label}</button>
              ))}
            </div>
            <p className="mt-3 text-xs text-slate-600 dark:text-slate-400">{t.exampleNote}</p>
          </div>
        </section>

        <section className={section} aria-labelledby="questions">
          <h2 id="questions" className="font-semibold text-slate-900 dark:text-white">{t.questionsTitle}</h2>
          <p className="mt-2 text-sm leading-6 text-slate-700 dark:text-slate-300">
            {t.questions}{' '}
            <a href={mailto} onClick={() => track('sponsor-contact', { method: 'email', source: 'advertise' })} className="inline-flex items-center gap-1 font-medium text-emerald-800 underline dark:text-emerald-300">
              <Mail aria-hidden="true" className="h-3.5 w-3.5" />{SPONSOR_EMAIL}
            </a>
          </p>
        </section>
      </div>
    </div>
  );
}
