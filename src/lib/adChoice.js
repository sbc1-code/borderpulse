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
export const AD_OPT_OUT_KEY = 'borderPulse_adOptOut';
let saveFailed = false;

export function globalPrivacyControl(nav = globalThis.navigator) {
  try { return nav?.globalPrivacyControl === true; }
  catch { return false; }
}

export function storedAdOptOut() {
  try { return globalThis.localStorage.getItem(AD_OPT_OUT_KEY) === '1'; }
  catch { return null; }
}

// Do not assume consent when the saved choice cannot be read.
export function adOptOutReason({ nav = globalThis.navigator, stored = storedAdOptOut() } = {}) {
  if (globalPrivacyControl(nav)) return 'gpc';
  if (stored === null || saveFailed) return 'unavailable';
  if (stored) return 'button';
  return null;
}

export function saleOptOut(options) {
  return adOptOutReason(options) !== null;
}

export function setAdOptOut(optOut) {
  try {
    if (optOut) globalThis.localStorage.setItem(AD_OPT_OUT_KEY, '1');
    else globalThis.localStorage.removeItem(AD_OPT_OUT_KEY);
    saveFailed = storedAdOptOut() !== optOut;
  } catch { saveFailed = true; }
  return !saveFailed;
}
