import { sponsorForGuide, sponsorsByCityForGuide } from './sponsors.js';
import { isMedicalGuide } from './medicalGuide.js';

// One Google spot after a guide and its next step. Never on a guide that
// carries a local business card, and never on a medical guide, where Google
// could show a rival clinic beside the card or a health ad beside the advice.
export function guideTakesGoogleAd(slug, tags, today) {
  return !sponsorForGuide(slug, today) && sponsorsByCityForGuide(slug, today).length === 0 && !isMedicalGuide(tags);
}
