// Where the live crossing and city pages come from on Vercel, with no other
// imports so the function can parse a request before it loads anything else.
//
// On Vercel a static file wins over a vercel.json rewrite. The Vercel build
// moves the prerendered crossing and city pages from their public paths to
// /_live/<kind>/<slug>/ (scripts/stage-live-pages.mjs), so the public path has
// no file and the rewrite reaches api/live-page.js. The function reads the
// staged page and swaps only the <main data-prerender> block for one built
// from the cached CBP feed. Everything else in the page is passed through.

export const LIVE_DIR = '_live';

export const LIVE_PAGE_KINDS = Object.freeze({
  crossing: Object.freeze({ type: 'crossing', lang: 'en', marker: 'crossing-snapshot' }),
  cruce: Object.freeze({ type: 'crossing', lang: 'es', marker: 'crossing-snapshot' }),
  city: Object.freeze({ type: 'city', lang: 'en', marker: 'city-report' }),
  ciudad: Object.freeze({ type: 'city', lang: 'es', marker: 'city-report' }),
});

const SLUG = /^[a-z0-9][a-z0-9-]{0,119}$/;

export function isLiveSlug(slug) {
  return typeof slug === 'string' && SLUG.test(slug);
}

// null for anything that is not one of the four page kinds with a plain slug,
// so no request can steer the internal read outside /_live/.
export function livePageTarget(kind, slug) {
  const config = Object.hasOwn(LIVE_PAGE_KINDS, kind) ? LIVE_PAGE_KINDS[kind] : null;
  if (!config || !isLiveSlug(slug)) return null;
  return {
    kind,
    slug,
    ...config,
    publicPath: `/${kind}/${slug}/`,
    internalPath: `/${LIVE_DIR}/${kind}/${slug}/`,
  };
}
