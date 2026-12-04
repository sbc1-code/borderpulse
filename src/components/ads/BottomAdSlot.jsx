import React from 'react';
import AdsterraBanner from './AdsterraBanner';
import { BOTTOM_AD } from '@/lib/adSlots';

/**
 * The second ad position, at the end of a page.
 *
 * A page with a sponsor keeps the sponsor card in the first spot, after the
 * answer, and carries the network ad here instead: the sponsor is never moved
 * down and the page still has at most two commercial spots. That page has no
 * other network ad, so it uses the Native Banner.
 *
 * A page without a sponsor already shows the Native Banner after the answer
 * (Adsterra allows one per page), so this spot renders nothing until
 * src/lib/adSlots.js names a fixed-size Banner placement for it.
 */
export default function BottomAdSlot({ language = 'en', sponsored = false, slot = 'crossing-bottom' }) {
  const label = language === 'es' ? 'Publicidad' : 'Advertisement';
  if (sponsored) return <AdsterraBanner label={label} language={language} slot={slot} />;
  if (!BOTTOM_AD) return null;
  return (
    <AdsterraBanner
      containerId={BOTTOM_AD.containerId}
      scriptSrc={BOTTOM_AD.scriptSrc}
      banner={BOTTOM_AD.banner || null}
      label={label}
      language={language}
      slot="bottom-banner"
    />
  );
}
