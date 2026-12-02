// Counts visits that came from a shared wait link (src/lib/shareLink.js).
// Umami already reports the UTM tags on the pageview; this event adds the
// crossing, so the dashboard shows which crossings' shares bring people back.
// Umami loads deferred, so wait for it briefly; give up quietly otherwise.
import { track } from './analytics.js';
import { cleanSlug, shareArrival } from './shareLink.js';

export function arrivalFromLocation(loc) {
  const source = shareArrival(loc?.search);
  if (!source) return null;
  const match = /^\/(?:crossing|cruce)\/([^/]+)\/?$/.exec(loc?.pathname || '');
  const slug = match ? cleanSlug(match[1]) : null;
  return slug ? { slug, source } : { source };
}

export function trackShareArrival({ tries = 20, delay = 500 } = {}) {
  if (typeof window === 'undefined') return;
  const data = arrivalFromLocation(window.location);
  if (!data) return;
  let left = tries;
  const attempt = () => {
    const u = window.umami;
    if (u && (typeof u.track === 'function' || typeof u === 'function')) {
      track('share-arrival', data);
      return;
    }
    left -= 1;
    if (left > 0) window.setTimeout(attempt, delay);
  };
  attempt();
}
