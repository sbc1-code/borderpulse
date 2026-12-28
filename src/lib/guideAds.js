import { sponsorForGuide, sponsorsByCityForGuide } from './sponsors.js';

// One Google spot after a guide and its next step, on every guide that carries
// no local business card (owner, 2026-12-28: the sponsor takes priority, and a
// page without one gets an ad). Medical guides without a card included.
export function guideTakesGoogleAd(slug, tags, today) {
  return !sponsorForGuide(slug, today) && sponsorsByCityForGuide(slug, today).length === 0;
}
