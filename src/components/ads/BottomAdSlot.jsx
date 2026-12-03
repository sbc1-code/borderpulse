import React from 'react';
import AdsterraBanner from './AdsterraBanner';
import { BOTTOM_AD } from '@/lib/adSlots';

/**
 * The second ad position, at the end of a page. Renders nothing until
 * src/lib/adSlots.js names a placement for it, and nothing on a page that
 * shows a sponsor: a sponsor and a network ad do not share a page.
 */
export default function BottomAdSlot({ language = 'en', sponsored = false }) {
  if (!BOTTOM_AD || sponsored) return null;
  return (
    <AdsterraBanner
      containerId={BOTTOM_AD.containerId}
      scriptSrc={BOTTOM_AD.scriptSrc}
      banner={BOTTOM_AD.banner || null}
      label={language === 'es' ? 'Publicidad' : 'Advertisement'}
      language={language}
    />
  );
}
