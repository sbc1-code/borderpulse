import React, { useEffect, useRef, useState } from 'react';
import { observeAdSlot } from '@/lib/adSlotDiagnostics';
import { watchAdNavigation } from '@/lib/adNavigation';
import { networkAdsAllowed } from '@/lib/adRegion';
import { AD_OPT_OUT_KEY, saleOptOut } from '@/lib/adChoice';
import { ADSTERRA_ENABLED } from '@/lib/adSlots';

/**
 * AdsterraBanner — lazy-injects the Adsterra Native Banner script.
 * Container id + script URL come from the publisher dashboard at
 * https://beta.publishers.adsterra.com (account: sbecerra).
 *
 * Renders a stable <div id={containerId}> into which Adsterra's runtime
 * writes the ad. If the script is blocked (ad-blocker, network), the ad
 * simply doesn't render — nothing else breaks.
 *
 * Reserve space while the ad loads to reduce layout shifts. Tiles can stack
 * vertically on phones. Release the space if the script fails or leaves
 * the container empty.
 *
 * The script is not requested at all in EU, EEA, UK and Swiss time zones
 * (src/lib/adRegion.js): there is no consent banner for it there. It is also
 * not requested after a "do not sell or share" opt-out or with a Global
 * Privacy Control signal (src/lib/adChoice.js).
 */
const EMPTY_AFTER_MS = 6000;
// borderpulse.com Adsterra site 5724428, Native Banner placement 29055831.
const DEFAULT_CONTAINER = 'container-180a8c300ca7dd92be799ce6c11cd06a';
const DEFAULT_SCRIPT = 'https://bauval.org/21/180a8c300ca7dd92be799ce6c11cd06a';

export default function AdsterraBanner({
  containerId = DEFAULT_CONTAINER,
  scriptSrc = DEFAULT_SCRIPT,
  label = 'Advertisement',
  language = 'en',
  // An Adsterra "Banner" placement (fixed size, served in an iframe) instead of
  // the Native Banner: pass its key, width and height. Adsterra allows one
  // Native Banner per website, so a second position on a page needs this.
  banner = null,
  // Placement name for the fill diagnostics (src/lib/adSlotDiagnostics.js).
  slot = 'dashboard-native',
}) {
  const hostRef = useRef(null);
  const containerRef = useRef(null);
  const scriptRef = useRef(null);
  const diagnosticsRef = useRef(new Set());
  const [allowed] = useState(() => ADSTERRA_ENABLED && networkAdsAllowed() && !saleOptOut());
  const [reserve, setReserve] = useState(true);

  useEffect(() => {
    if (!hostRef.current) return undefined;
    const respectChoice = event => {
      if (event.key === AD_OPT_OUT_KEY && event.newValue === '1') window.location.reload();
    };
    window.addEventListener('storage', respectChoice);
    const shouldInject = !scriptRef.current;
    if (shouldInject && banner) {
      // Adsterra's banner script reads the global atOptions when it runs and
      // writes its iframe next to itself, so both go inside the container.
      window.atOptions = {
        key: banner.key,
        format: 'iframe',
        height: banner.height,
        width: banner.width,
        params: {},
      };
    }
    if (shouldInject) {
      const s = document.createElement('script');
      s.async = true;
      if (!banner) s.setAttribute('fetchpriority', 'high');
      s.setAttribute('data-cfasync', 'false');
      s.src = scriptSrc;
      scriptRef.current = s;
    }
    const cleanup = observeAdSlot(scriptRef.current, containerRef.current, diagnosticsRef.current, slot);
    const script = scriptRef.current;
    const container = containerRef.current;
    // Install before the tag can run, including redirects during its initial load.
    const stopWatching = watchAdNavigation();
    script.addEventListener('error', stopWatching);
    const release = () => setReserve(false);
    const releaseIfEmpty = () => { if (!container?.firstElementChild) release(); };
    script.addEventListener('error', release);
    const timer = setTimeout(releaseIfEmpty, EMPTY_AFTER_MS);
    // Attach listeners first; effect replays reuse the script without another
    // ad request. A failed script remains visually silent and is not retried.
    if (shouldInject) (banner ? containerRef.current : hostRef.current).appendChild(scriptRef.current);
    return () => {
      window.removeEventListener('storage', respectChoice);
      stopWatching();
      script.removeEventListener('error', stopWatching);
      script.removeEventListener('error', release);
      clearTimeout(timer);
      cleanup();
    };
  }, [scriptSrc, containerId, allowed, banner]);

  if (!allowed) return null;

  return (
    <div className="w-full max-w-full overflow-x-clip flex flex-col items-center my-6" data-ad-slot="network">
      <span className="text-[10px] uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">{label}</span>
      <p className="mb-2 text-center text-[11px] text-slate-500">
        {language === 'en' ? 'Ads help support BorderPulse. Served by Adsterra.' : 'Los anuncios ayudan a mantener BorderPulse. Publicados por Adsterra.'}{' '}
        <a href={language === 'en' ? '/privacy/#advertising' : '/privacidad/#advertising'} className="underline underline-offset-2">
          {language === 'en' ? 'Privacy details' : 'Detalles de privacidad'}
        </a>
      </p>
      <div
        ref={hostRef}
        className={`w-full max-w-full min-w-0 overflow-x-clip flex justify-center ${reserve && !banner ? 'min-h-[430px] min-[680px]:min-h-[260px]' : ''}`}
        style={{
          contain: 'layout inline-size',
          ...(reserve && banner ? { minHeight: banner.height } : {}),
        }}
      >
        <div
          ref={containerRef}
          id={containerId}
          className="min-w-0 max-w-full overflow-x-clip"
          style={banner ? { width: banner.width, maxWidth: '100%' } : { width: '100%', maxWidth: '100%' }}
        />
      </div>
    </div>
  );
}
