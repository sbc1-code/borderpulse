// The ad network script (Adsterra) is not loaded for browsers whose clock is
// set to a time zone in the European Union, the EEA, the United Kingdom or
// Switzerland. Those places require consent before a third-party ad script
// reads or stores identifiers, and Border Pulse has no consent banner. Nearly
// all visits come from the United States and Mexico, so this costs almost
// nothing and needs no new service, lookup or cookie.
//
// The time zone is read in the browser and never sent anywhere. It is a
// coarse signal: a traveler whose phone is still on a home time zone is
// treated by that time zone. Every "Europe/" zone is included, which also
// covers countries outside the EU (it errs toward not loading the ad).
const OUTSIDE_EUROPE_PREFIX = new Set([
  'Atlantic/Reykjavik', 'Atlantic/Canary', 'Atlantic/Madeira', 'Atlantic/Azores', 'Atlantic/Faroe',
  'Arctic/Longyearbyen', 'Asia/Nicosia', 'Asia/Famagusta',
  // French overseas departments and Saint-Martin are EU territory.
  'America/Guadeloupe', 'America/Martinique', 'America/Cayenne', 'America/Marigot',
  'Indian/Reunion', 'Indian/Mayotte',
]);

export function isConsentRegionTimeZone(timeZone) {
  if (typeof timeZone !== 'string' || !timeZone) return false;
  return timeZone.startsWith('Europe/') || OUTSIDE_EUROPE_PREFIX.has(timeZone);
}

export function browserTimeZone() {
  try {
    return new Intl.DateTimeFormat().resolvedOptions().timeZone || '';
  } catch {
    return '';
  }
}

// False where the ad script is held back. Unknown time zone: ads load, as before.
export function networkAdsAllowed(timeZone = browserTimeZone()) {
  return !isConsentRegionTimeZone(timeZone);
}
