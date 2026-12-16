import React, { lazy, Suspense } from 'react';
import SponsoredCard from '@/components/sponsors/SponsoredCard';
import { sponsorForPort } from '@/lib/sponsors';

// Keep the banner and its diagnostics out of the initial page download.
// A failed optional chunk must leave the crossing information usable.
const AdsterraBanner = lazy(() => import('./AdsterraBanner').catch(() => ({ default: () => null })));

/**
 * The one commercial spot for a page that did not carry one yet (best time,
 * compare, walk or drive, lane flip, atlas, guide index). Place it below the
 * page's answer, never above it, and never on embeds or city directories.
 *
 * With `portNumber`, a port that has a sponsor shows the sponsor card instead
 * of the network ad: these pages have one commercial spot, never both.
 */
export default function PageAdSlot({ portNumber, placement, language = 'en' }) {
  const sponsor = portNumber != null ? sponsorForPort(portNumber) : null;
  if (sponsor) return <SponsoredCard sponsor={sponsor} placement={placement} language={language} />;
  return (
    <Suspense fallback={null}>
      <AdsterraBanner label={language === 'es' ? 'Publicidad' : 'Advertisement'} language={language} slot="page-native" />
    </Suspense>
  );
}
