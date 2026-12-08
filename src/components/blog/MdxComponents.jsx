import { lazy, Suspense } from 'react';
import { Link } from 'react-router-dom';
import { useLang } from '@/lib/LangContext';
import OfficialSource from './OfficialSource';
import BestTimeChart from './BestTimeChart';
import CrossingRankings from './CrossingRankings';
import InArticleAd from './InArticleAd';
import CrossingWaitLinks from './CrossingWaitLinks';
import FeaturedSponsor from './FeaturedSponsor';
import ClinicRequest from './ClinicRequest';
import { lazyWithRetry } from '@/lib/lazyWithRetry';

// Camera players load in their own chunk, only on guides that use them.
const CrossingCameras = lazyWithRetry(() => import('./CrossingCameras'));
// The end-of-guide ad spot renders nothing until a sponsor or a fixed banner is set,
// so it loads on demand and adds nothing to every guide's bundle.
const BottomAdSlot = lazyWithRetry(() => import('@/components/ads/BottomAdSlot'));
// Only the Laredo bridge cameras guides use this, and it pulls in the camera
// table, so it loads on demand instead of riding in every guide's bundle.
const BridgeStillsLazy = lazy(() => import('./BridgeStills'));
function BridgeStills(props) {
  return (
    <Suspense fallback={null}>
      <BridgeStillsLazy {...props} />
    </Suspense>
  );
}

// Spanish posts link the Spanish crossing page, like CrossingWaitLinks.
function CrossingLink({ slug, children }) {
  const lang = useLang();
  return (
    <Link to={`/${lang === 'es' ? 'cruce' : 'crossing'}/${slug}/`} className="text-emerald-700 dark:text-emerald-400 underline">
      {children}
    </Link>
  );
}

export const mdxComponents = {
  OfficialSource,
  BestTimeChart,
  CrossingRankings,
  CrossingLink,
  InArticleAd,
  CrossingWaitLinks,
  FeaturedSponsor,
  ClinicRequest,
  CrossingCameras: (props) => <Suspense fallback={null}><CrossingCameras {...props} /></Suspense>,
  BottomAdSlot: (props) => <div className="not-prose"><Suspense fallback={null}><BottomAdSlot {...props} /></Suspense></div>,
  BridgeStills,
  a: (props) => {
    const isExternal = /^https?:\/\//.test(props.href || '');
    if (isExternal) {
      return <a {...props} target="_blank" rel="noopener noreferrer" />;
    }
    return <a {...props} />;
  },
};
