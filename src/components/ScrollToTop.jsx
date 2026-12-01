import { useEffect, useRef } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';

// How long a section link keeps its section in place while the page settles,
// and how long the page must be still before it stops.
const SECTION_LIMIT_MS = 8000;
const SECTION_QUIET_MS = 900;
// Anchors a page handles itself (the home search field takes focus instead).
const OWN_ANCHORS = new Set(['find']);

// New pages start at the top. Back/forward (POP) keeps the browser's own
// scroll restoration. Only a pathname change counts, so query-only changes
// (lane, map selection) keep their position.
//
// A link to a section (#id) goes to that section. Pages load on demand, so
// the section is usually not on the page yet when the address changes, and on
// a direct load the browser's own jump is lost when the app draws the page.
// So the section is held in place until the page stops changing, and the
// reader's first touch, wheel, key or click ends that at once.
export default function ScrollToTop() {
  const { pathname, hash, key } = useLocation();
  const navigationType = useNavigationType();
  const previous = useRef(pathname);
  const firstLoad = useRef(true);

  useEffect(() => {
    if (previous.current === pathname) return;
    previous.current = pathname;
    if (navigationType === 'POP' || hash) return;
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [pathname, hash, navigationType]);

  useEffect(() => {
    const initial = firstLoad.current;
    firstLoad.current = false;
    if (!hash || hash.length < 2) return undefined;
    if (initial) {
      // A reload or a Back into the site keeps the position the browser restores.
      const entry = globalThis.performance?.getEntriesByType?.('navigation')?.[0];
      if (entry && entry.type !== 'navigate') return undefined;
    } else if (navigationType === 'POP') return undefined;

    let id;
    try { id = decodeURIComponent(hash.slice(1)); } catch { return undefined; }
    if (!id || OWN_ANCHORS.has(id)) return undefined;

    let frame = 0;
    let quiet = 0;
    let stopped = false;
    const inputs = ['wheel', 'touchstart', 'keydown', 'pointerdown'];
    const stop = () => {
      if (stopped) return;
      stopped = true;
      observer.disconnect();
      cancelAnimationFrame(frame);
      clearTimeout(quiet);
      clearTimeout(limit);
      inputs.forEach((name) => window.removeEventListener(name, stop, true));
    };
    const place = () => {
      frame = 0;
      if (stopped) return;
      const target = document.getElementById(id);
      if (!target) return;
      target.scrollIntoView({ block: 'start', behavior: 'instant' });
      clearTimeout(quiet);
      quiet = setTimeout(stop, SECTION_QUIET_MS);
    };
    const schedule = () => { if (!frame && !stopped) frame = requestAnimationFrame(place); };
    const observer = new MutationObserver(schedule);
    observer.observe(document.body, { childList: true, subtree: true });
    const limit = setTimeout(stop, SECTION_LIMIT_MS);
    inputs.forEach((name) => window.addEventListener(name, stop, { capture: true, passive: true }));
    schedule();
    return stop;
  }, [hash, key, navigationType]);

  return null;
}
