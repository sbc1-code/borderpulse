// Observe only while the ad is mounted. Navigation events describe the
// browser's intent, not which script caused it. Never delay or cancel a visit.
export function watchAdNavigation(view = window) {
  const navigation = view.navigation;
  if (!navigation?.addEventListener || view.top !== view) return () => {};

  function report(event) {
    if (!event.isTrusted || event.userInitiated !== false || event.formData ||
        event.downloadRequest != null || !['push', 'replace'].includes(event.navigationType)) return;
    try {
      const url = new URL(event.destination.url);
      if (!['http:', 'https:'].includes(url.protocol) ||
          url.origin === view.location.origin ||
          ['borderpulse.com', 'www.borderpulse.com'].includes(url.hostname)) return;
      // At most one signal per mount. The destination stays in this browser.
      stop();
      view.fetch('/api/ad-navigation', {
        method: 'POST', mode: 'same-origin', credentials: 'omit',
        referrerPolicy: 'origin', keepalive: true, redirect: 'error',
        headers: { 'X-BorderPulse-Event': 'ad-navigation-v1' },
      }).catch(() => {});
    } catch { /* Reporting must never interrupt navigation. */ }
  }
  function stop() { navigation.removeEventListener('navigate', report); }
  navigation.addEventListener('navigate', report);
  return stop;
}
