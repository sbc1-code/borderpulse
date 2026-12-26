import React, { Suspense } from 'react';
import { lazyWithRetry as lazy } from '@/lib/lazyWithRetry';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { isClinicPath } from '@/lib/clinicPages';
import ScrollToTop from '@/components/ScrollToTop';
import Layout from '@/Layout';
import ErrorBoundary from '@/components/ErrorBoundary';

// Every route is code-split, the home dashboard included. Most visits land on
// a crossing page or a guide from search, and none of them should download the
// dashboard first. Each prerendered page preloads its own route chunk (see
// scripts/prerender.mjs), so the split does not add a request waterfall.
const Dashboard = lazy(() => import('@/pages/Dashboard'));
const CrossingDetail = lazy(() => import('@/pages/CrossingDetail'));
const Blog = lazy(() => import('@/pages/Blog'));
const BlogPost = lazy(() => import('@/pages/BlogPost'));
const Embed = lazy(() => import('@/pages/Embed'));
const EmbedCity = lazy(() => import('@/pages/EmbedCity'));
const WidgetGuide = lazy(() => import('@/pages/WidgetGuide'));
const BestTime = lazy(() => import('@/pages/BestTime'));
const BestTimeIndex = lazy(() =>
  import('@/pages/BestTime').then((m) => ({ default: m.BestTimeIndex })),
);
const About = lazy(() => import('@/pages/About'));
const Methodology = lazy(() => import('@/pages/Methodology'));
const Compare = lazy(() => import('@/pages/Compare'));
const WalkOrDrive = lazy(() => import('@/pages/WalkOrDrive'));
const Privacy = lazy(() => import('@/pages/Privacy'));
const Legal = lazy(() => import('@/pages/Legal'));
const CrossingConsole = lazy(() => import('@/pages/CorridorRedirect'));
const LaneFlip = lazy(() => import('@/pages/LaneFlip'));
const CityGuide = lazy(() => import('@/pages/CityGuide'));
const Cities = lazy(() => import('@/pages/Cities'));
const Atlas = lazy(() => import('@/pages/Atlas'));

function RouteFallback() {
  return (
    <div className="p-6 max-w-[1100px] mx-auto text-sm text-slate-500 dark:text-slate-400">
      Loading…
    </div>
  );
}

// Router transitions normally retain scripts from the previous page.
// Cross the clinic boundary with a fresh document, including Back/Forward.
const startedInClinic = isClinicPath(window.location.pathname);
function ChangeDocument() {
  React.useLayoutEffect(() => { window.location.reload(); }, []);
  return null;
}

function LayoutRoutes() {
  if (isClinicPath(useLocation().pathname) !== startedInClinic) return <ChangeDocument />;
  return (
    <Layout>
      <Suspense fallback={<RouteFallback />}>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/es" element={<Dashboard />} />
          <Route path="/crossing/:slug" element={<CrossingDetail />} />
          <Route path="/cruce/:slug" element={<CrossingDetail forcedLang="es" />} />
          <Route path="/best-time" element={<BestTimeIndex />} />
          <Route path="/best-time/:slug" element={<BestTime />} />
          <Route path="/blog" element={<Blog />} />
          <Route path="/blog/:slug" element={<BlogPost />} />
          <Route path="/api" element={<Navigate to="/methodology/" replace />} />
          <Route path="/about" element={<About />} />
          <Route path="/methodology" element={<Methodology lang="en" />} />
          <Route path="/metodologia" element={<Methodology lang="es" />} />
          <Route path="/compare/:pair" element={<Compare />} />
          <Route path="/corridor/san-diego-tijuana" element={<CrossingConsole />} />
          <Route path="/walk-or-drive/:slug" element={<WalkOrDrive />} />
          <Route path="/lane-flip" element={<LaneFlip />} />
          <Route path="/lane-flip/:slug" element={<LaneFlip />} />
          <Route path="/privacy" element={<Privacy lang="en" />} />
          <Route path="/privacidad" element={<Privacy lang="es" />} />
          <Route path="/terms" element={<Legal page="terms" lang="en" />} />
          <Route path="/terminos" element={<Legal page="terms" lang="es" />} />
          <Route path="/disclosures" element={<Legal page="disclosures" lang="en" />} />
          <Route path="/avisos" element={<Legal page="disclosures" lang="es" />} />
          <Route path="/accessibility" element={<Legal page="accessibility" lang="en" />} />
          <Route path="/accesibilidad" element={<Legal page="accessibility" lang="es" />} />
          {/* Retired sales pages. vercel.json redirects them; these cover other hosts. */}
          <Route path="/feature-your-business" element={<Navigate to="/disclosures/" replace />} />
          <Route path="/media-kit" element={<Navigate to="/disclosures/" replace />} />
          <Route path="/anunciate" element={<Navigate to="/avisos/" replace />} />
          <Route path="/kit-de-medios" element={<Navigate to="/avisos/" replace />} />
          <Route path="/cities" element={<Cities lang="en" />} />
          <Route path="/ciudades" element={<Cities lang="es" />} />
          <Route path="/city/:city" element={<CityGuide lang="en" />} />
          <Route path="/ciudad/:city" element={<CityGuide lang="es" />} />
          <Route path="/atlas" element={<Atlas lang="en" />} />
          <Route path="/es/atlas" element={<Atlas lang="es" />} />
          <Route path="/widget" element={<WidgetGuide lang="en" />} />
          <Route path="/es/widget" element={<WidgetGuide lang="es" />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </Layout>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <ErrorBoundary>
        <Suspense fallback={<RouteFallback />}>
          <Routes>
            <Route path="/embed/city/:city" element={<EmbedCity />} />
            <Route path="/embed/:slug" element={<Embed />} />
            <Route path="*" element={<LayoutRoutes />} />
          </Routes>
        </Suspense>
      </ErrorBoundary>
    </BrowserRouter>
  );
}
