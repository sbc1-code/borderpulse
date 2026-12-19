import { useContext } from 'react';
import { useParams } from 'react-router-dom';
import { LangContext } from '@/lib/LangContext';
import SponsoredCard from '@/components/sponsors/SponsoredCard';
import { sponsorForGuide } from '@/lib/sponsors';

// Places this guide's sponsor (if any) where the article calls for it. A guide
// that covers several cities passes `city` to place each city's card.
export default function FeaturedSponsor({ city = null }) {
  const lang = useContext(LangContext) || 'en';
  const { slug } = useParams();
  return <SponsoredCard sponsor={sponsorForGuide(slug, undefined, city)} placement={`guide-${slug}`} language={lang} />;
}
