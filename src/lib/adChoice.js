// Keep opt-outs saved before the move to direct sponsorships. Global Privacy
// Control takes priority. Sponsor cards do not load third-party ad scripts.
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
