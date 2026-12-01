// "Add to home screen", offered when it helps instead of whenever the browser
// decides. Chrome and Edge fire `beforeinstallprompt` early in a page's life,
// often before any component that wants it has mounted, so the event is
// caught here (imported from src/main.jsx) and held until the install card
// asks for it. iPhone and iPad have no such event; the card shows the two
// manual steps there.
import { track } from './analytics.js';

let deferred = null;
const listeners = new Set();
const notify = () => listeners.forEach((listener) => listener());

export function isStandalone() {
  if (typeof window === 'undefined') return false;
  return Boolean(window.matchMedia?.('(display-mode: standalone)').matches) || window.navigator?.standalone === true;
}

export function installPlatform() {
  if (typeof navigator === 'undefined') return 'desktop';
  const ua = navigator.userAgent || '';
  // iPadOS reports itself as a Mac; a Mac with a touch screen is an iPad.
  if (/iphone|ipad|ipod/i.test(ua) || (/macintosh/i.test(ua) && navigator.maxTouchPoints > 1)) return 'ios';
  if (/android/i.test(ua)) return 'android';
  return 'desktop';
}

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    deferred = event;
    notify();
  });
  window.addEventListener('appinstalled', () => {
    deferred = null;
    track('app-installed', { platform: installPlatform() });
    notify();
  });
}

export const canPromptInstall = () => Boolean(deferred);

// Shows the browser's own install dialog. Resolves 'accepted', 'dismissed' or null.
export async function promptInstall() {
  const event = deferred;
  if (!event) return null;
  deferred = null;
  notify();
  try {
    event.prompt();
    const choice = await event.userChoice;
    return choice?.outcome || null;
  } catch {
    return null;
  }
}

export function onInstallAvailability(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
