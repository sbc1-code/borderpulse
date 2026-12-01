// "Do not sell or share": the visitor's choice to keep the network ad script
// off this browser. Two signals count, and either one is enough:
//   - the opt-out button on the privacy page, kept in local storage on this
//     browser (`borderPulse_adOptOut` = '1');
//   - a Global Privacy Control signal sent by the browser
//     (navigator.globalPrivacyControl === true).
// Loading the third-party ad script lets the ad network collect data from the
// browser, which some U.S. state laws treat as a sale or share. Sponsor cards,
// cookieless analytics and everything else on the page are unaffected.
// No server, cookie or new service is involved.
import { readStorage, writeStorage } from './browserStorage.js';

export const AD_OPT_OUT_KEY = 'borderPulse_adOptOut';

export function globalPrivacyControl(nav = globalThis.navigator) {
  try { return nav?.globalPrivacyControl === true; }
  catch { return false; }
}

export function storedAdOptOut() {
  return readStorage(AD_OPT_OUT_KEY) === '1';
}

// 'gpc' | 'button' | null. GPC wins when both are set, since the button cannot undo it.
export function adOptOutReason({ nav = globalThis.navigator, stored = storedAdOptOut() } = {}) {
  if (globalPrivacyControl(nav)) return 'gpc';
  if (stored) return 'button';
  return null;
}

export function saleOptOut(options) {
  return adOptOutReason(options) !== null;
}

export function setAdOptOut(optOut) {
  if (optOut) return writeStorage(AD_OPT_OUT_KEY, '1');
  try { globalThis.localStorage.removeItem(AD_OPT_OUT_KEY); return true; }
  catch { return false; }
}
