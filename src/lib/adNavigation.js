// An injected script can leave timers behind after the slot unmounts.
// Keep one guard for the lifetime of this document, before the first tag.
let installed = false;
export function canGuardAds(view = window) {
  return view.top === view && !!view.navigation?.addEventListener &&
    !!view.NavigateEvent && 'userInitiated' in view.NavigateEvent.prototype;
}

export function protectAdNavigation() {
  if (!installed) {
    watchAdNavigation();
    installed = true;
  }
}

export function watchAdNavigation(view = window) {
  const navigation = view.navigation;
  if (!navigation?.addEventListener || view.top !== view) return () => {};
  let reported = false;

  function report(event) {
    if (!event.isTrusted || event.userInitiated !== false || event.formData ||
        event.downloadRequest != null || !['push', 'replace'].includes(event.navigationType)) return;
    try {
      const url = new URL(event.destination.url);
      if (!['http:', 'https:'].includes(url.protocol) ||
          url.origin === view.location.origin ||
          ['borderpulse.com', 'www.borderpulse.com'].includes(url.hostname)) return;
      // Cancel synchronously, even on repeat attempts or if reporting fails.
      if (event.cancelable) event.preventDefault();
      if (reported) return;
      reported = true;
      view.fetch('/api/ad-navigation', {
        method: 'POST', mode: 'same-origin', credentials: 'omit',
        referrerPolicy: 'origin', keepalive: true, redirect: 'error',
        headers: { 'X-BorderPulse-Event': 'ad-navigation-v1' },
      }).catch(() => {});
    } catch { /* A failed warning must not break the guard. */ }
  }
  function stop() { navigation.removeEventListener('navigate', report); }
  navigation.addEventListener('navigate', report);
  return stop;
}
