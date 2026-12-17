import React from 'react';
import SponsoredCard from './SponsoredCard';
import { sponsorForPort } from '@/lib/sponsors';

export default function PortSponsor({ portNumber, placement, language = 'en' }) {
  const sponsor = sponsorForPort(portNumber);
  return sponsor ? <SponsoredCard sponsor={sponsor} placement={placement} language={language} /> : null;
}
