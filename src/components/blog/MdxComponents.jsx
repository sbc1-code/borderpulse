import { Link } from 'react-router-dom';
import { useLang } from '@/lib/LangContext';
import OfficialSource from './OfficialSource';
import BestTimeChart from './BestTimeChart';
import CrossingRankings from './CrossingRankings';
import InArticleAd from './InArticleAd';
import CrossingWaitLinks from './CrossingWaitLinks';
import FeaturedSponsor from './FeaturedSponsor';
import ClinicRequest from './ClinicRequest';
import BridgeStills from './BridgeStills';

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
  BridgeStills,
  a: (props) => {
    const isExternal = /^https?:\/\//.test(props.href || '');
    if (isExternal) {
      return <a {...props} target="_blank" rel="noopener noreferrer" />;
    }
    return <a {...props} />;
  },
};
