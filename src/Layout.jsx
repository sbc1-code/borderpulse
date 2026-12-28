import React, { useEffect, useState, useCallback, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { BookOpen, Building2, Menu, Moon, Search, Star, Sun, X } from 'lucide-react';
import BorderPulseLogo from '@/components/BorderPulseLogo';
import { themeValue, readStorage, writeStorage } from '@/lib/browserStorage';
import { usePersistentLanguage } from '@/lib/useLanguage';
import { normalizeLane, withLane } from '@/lib/laneContext';
import { useMyCrossing } from '@/lib/myCrossing';
import { REPORT_CITY_LINKS } from '@/lib/reportCityLinks';
import { track } from '@/lib/analytics';

// The border mark from the logo, as a tab icon: two posts and the crossing point.
function WaitsIcon({ className }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
      <path d="M12 3v6M12 15v6" />
      <circle cx="12" cy="12" r="2.2" />
    </svg>
  );
}

const COPY = {
  en: {
    skip: 'Skip to content',
    home: 'BorderPulse home',
    main: 'Main navigation',
    tabs: 'Shortcuts',
    waits: 'Waits',
    mine: 'My crossing',
    cities: 'Cities',
    guides: 'Guides',
    best: 'Best time',
    flips: 'Lane flips',
    atlas: 'Atlas',
    cameras: 'Cameras',
    menu: 'Menu',
    openMenu: 'Open menu',
    closeMenu: 'Close menu',
    search: 'Search crossings and cities',
    widget: 'Free widget',
    about: 'About',
    contact: 'Contact',
    methodology: 'Methodology',
    privacy: 'Privacy',
    terms: 'Terms',
    disclosures: 'Ads and AI disclosure',
    accessibility: 'Accessibility',
    doNotSell: 'Do not sell or share my info',
    legal: 'Legal',
    feature: 'Feature your business',
    bestLong: 'Best time to cross',
    source: 'Waits come from U.S. Customs and Border Protection (CBP). Each one shows the time CBP reported it.',
    independent: 'BorderPulse is independent and not affiliated with CBP or any government agency.',
    cityReports: 'City reports',
    site: 'BorderPulse',
    operator: 'Run by DIGITO, 5708 Hollister Ave Suite A PMB 1042, Goleta, CA 93117, USA',
  },
  es: {
    skip: 'Ir al contenido',
    home: 'Inicio de BorderPulse',
    main: 'Navegación principal',
    tabs: 'Atajos',
    waits: 'La línea',
    mine: 'Mi cruce',
    cities: 'Ciudades',
    guides: 'Guías',
    best: 'Mejor hora',
    flips: 'Carril rápido',
    atlas: 'Atlas',
    cameras: 'Cámaras',
    menu: 'Menú',
    openMenu: 'Abrir menú',
    closeMenu: 'Cerrar menú',
    search: 'Buscar cruces y ciudades',
    widget: 'Widget gratis',
    about: 'Acerca de',
    contact: 'Contacto',
    methodology: 'Metodología',
    privacy: 'Privacidad',
    terms: 'Términos',
    disclosures: 'Avisos de publicidad e IA',
    accessibility: 'Accesibilidad',
    doNotSell: 'No vender ni compartir mis datos',
    legal: 'Legal',
    feature: 'Anuncia tu negocio',
    bestLong: 'Mejor hora para cruzar',
    source: 'Las esperas vienen de Aduanas y Protección Fronteriza de EE. UU. (CBP). Cada una muestra la hora en que CBP la reportó.',
    independent: 'BorderPulse es independiente y no está afiliado a CBP ni a ninguna agencia de gobierno.',
    cityReports: 'Reportes por ciudad',
    site: 'BorderPulse',
    operator: 'Operado por DIGITO, 5708 Hollister Ave Suite A PMB 1042, Goleta, CA 93117, EE. UU.',
  },
};

// The live-cameras guide pair: every public camera by crossing, EN and ES.
const CAMERA_GUIDE_PATHS = ['/blog/live-border-crossing-cameras/', '/blog/camaras-en-vivo-garitas-y-puentes/'];

export default function Layout({ children }) {
  const location = useLocation();
  const navigate = useNavigate();
  const storedLanguage = usePersistentLanguage();
  const spanishHome = /^\/es\/?$/.test(location.pathname);
  const spanishCrossing = /^\/cruce\/[^/]+\/?$/.test(location.pathname);
  const spanishAtlas = /^\/es\/atlas\/?$/.test(location.pathname);
  const spanishWidget = /^\/es\/widget\/?$/.test(location.pathname);
  const spanishFixedRoute = /^\/(ciudad\/[^/]+|ciudades|metodologia|privacidad|terminos|avisos|accesibilidad|anunciate)\/?$/.test(location.pathname);
  const englishFixedRoute = /^\/(city\/[^/]+|cities|methodology|privacy|terms|disclosures|accessibility|feature-your-business)\/?$/.test(location.pathname);
  const language = spanishHome || spanishCrossing || spanishAtlas || spanishWidget || spanishFixedRoute
    ? 'es'
    : englishFixedRoute
      ? 'en'
      : storedLanguage;
  const es = language === 'es';
  const t = COPY[es ? 'es' : 'en'];
  useEffect(() => {
    if (!spanishHome) return;
    writeStorage('borderPulse_language', 'es');
    window.dispatchEvent(new StorageEvent('storage', { key: 'borderPulse_language', newValue: 'es' }));
  }, [spanishHome]);
  const [theme, setTheme] = useState(() => themeValue(readStorage('borderPulse_theme')));
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButton = useRef(null);
  const { crossing: myCrossing, lane: savedLane } = useMyCrossing();

  const applyTheme = useCallback((value) => {
    if (typeof document === 'undefined') return;
    document.documentElement.classList.toggle('dark', value === 'dark');
  }, []);

  useEffect(() => { applyTheme(theme); }, [theme, applyTheme]);

  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === 'borderPulse_theme') setTheme(themeValue(e.newValue));
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  useEffect(() => {
    const pageOwnsLanguage =
      /^\/(blog|city|ciudad|cruce)\/[^/]+\/?$/.test(location.pathname) ||
      /^\/(cities|ciudades|methodology|metodologia|privacy|privacidad|terms|terminos|disclosures|avisos|accessibility|accesibilidad|feature-your-business|anunciate|es|atlas|es\/atlas|widget|es\/widget)\/?$/.test(location.pathname);
    if (pageOwnsLanguage) return;
    document.documentElement.lang = language;
  }, [language, location.pathname]);

  // The menu sits above the tab bar. Escape closes it from anywhere and hands
  // focus back to the button that opened it.
  useEffect(() => {
    if (!menuOpen) return undefined;
    const onKey = (event) => {
      if (event.key !== 'Escape') return;
      setMenuOpen(false);
      menuButton.current?.focus();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    writeStorage('borderPulse_theme', next);
  };

  const changeLanguage = (lang) => {
    writeStorage('borderPulse_language', lang);
    window.dispatchEvent(new StorageEvent('storage', { key: 'borderPulse_language', newValue: lang }));
    if (lang === 'en' && spanishHome) {
      navigate({ pathname: '/', search: location.search, hash: location.hash });
      return;
    }
    if (lang === 'en' && spanishCrossing) {
      navigate({
        pathname: location.pathname.replace(/^\/cruce/, '/crossing'),
        search: location.search,
        hash: location.hash,
      });
      return;
    }
    const normalized = location.pathname.endsWith('/') ? location.pathname : `${location.pathname}/`;
    const fixedPairs = [
      ['/cities/', '/ciudades/'],
      ['/methodology/', '/metodologia/'],
      ['/privacy/', '/privacidad/'],
      ['/terms/', '/terminos/'],
      ['/disclosures/', '/avisos/'],
      ['/accessibility/', '/accesibilidad/'],
      ['/feature-your-business/', '/anunciate/'],
      ['/atlas/', '/es/atlas/'],
      ['/widget/', '/es/widget/'],
    ];
    for (const [enPath, esPath] of fixedPairs) {
      if (lang === 'es' && normalized === enPath) {
        navigate({ pathname: esPath, search: location.search, hash: location.hash });
        return;
      }
      if (lang === 'en' && normalized === esPath) {
        navigate({ pathname: enPath, search: location.search, hash: location.hash });
        return;
      }
    }
    if (lang === 'es' && /^\/city\/[^/]+\/$/.test(normalized)) {
      navigate({ pathname: normalized.replace(/^\/city\//, '/ciudad/'), search: location.search, hash: location.hash });
      return;
    }
    if (lang === 'en' && /^\/ciudad\/[^/]+\/$/.test(normalized)) {
      navigate({ pathname: normalized.replace(/^\/ciudad\//, '/city/'), search: location.search, hash: location.hash });
      return;
    }
    if (/^\/blog\/[^/]+\/$/.test(normalized) && typeof document !== 'undefined') {
      const alt = document.querySelector(`link[rel="alternate"][hreflang="${lang}"]`)?.getAttribute('href');
      if (alt) {
        try {
          const target = new URL(alt, window.location.origin);
          if (target.pathname !== normalized && target.pathname.startsWith('/blog/')) {
            navigate({ pathname: target.pathname, search: location.search, hash: location.hash });
          }
        } catch { /* ignore invalid alternate URL */ }
      }
    }
  };

  const isDark = theme === 'dark';
  const homePath = spanishHome ? '/es/' : '/';
  const onHome = location.pathname === '/' || spanishHome;
  const homeView = onHome ? new URLSearchParams(location.search).get('display') : null;
  const pageId = `page${location.pathname.replace(/[^a-zA-Z0-9]+/g, '-').replace(/-$/, '') || '-home'}${homeView === 'map' || homeView === 'list' ? `-${homeView}` : ''}`;
  const urlLane = normalizeLane(new URLSearchParams(location.search).get('lane'));
  const cityBase = es ? '/ciudad' : '/city';
  // The list of every city. It used to open one city (the saved crossing's, or
  // Tijuana), which read as if the site covered only that one.
  const citiesHref = es ? '/ciudades/' : '/cities/';
  // One tap back to the saved crossing, in the lane last chosen there.
  const myCrossingHref = myCrossing
    ? withLane(`${es ? '/cruce' : '/crossing'}/${myCrossing.slug}/`, savedLane)
    : `${homePath}#my-crossing`;
  const onMyCrossing = Boolean(myCrossing) && new RegExp(`^/(crossing|cruce)/${myCrossing.slug}/?$`).test(location.pathname);

  const camerasHref = es ? CAMERA_GUIDE_PATHS[1] : CAMERA_GUIDE_PATHS[0];
  const sections = [
    {
      key: 'waits',
      name: t.waits,
      href: withLane(homePath, urlLane),
      icon: WaitsIcon,
      current: onHome || (/^\/(crossing|cruce)\//.test(location.pathname) && !onMyCrossing) || location.pathname.startsWith('/corridor/'),
    },
    { key: 'cities', name: t.cities, href: citiesHref, icon: Building2, current: /^\/(city|ciudad|cities|ciudades)(\/|$)/.test(location.pathname) },
    { key: 'guides', name: t.guides, href: '/blog/', icon: BookOpen, current: location.pathname.startsWith('/blog') },
    // Cameras replaced Lane flips and Atlas in the main menu on 2026-12-16: camera
    // searches are measured demand (DECISIONS.md); those two pages had about 25
    // to 28 views a month and stay one tap away in the menu and the footer.
    { key: 'cameras', name: t.cameras, href: camerasHref, current: CAMERA_GUIDE_PATHS.some((p) => location.pathname.startsWith(p)) },
    { key: 'best', name: t.best, href: '/best-time/', current: location.pathname.startsWith('/best-time') },
  ];
  const secondary = [
    { name: t.flips, href: '/lane-flip/', current: location.pathname.startsWith('/lane-flip') },
    { name: t.atlas, href: es ? '/es/atlas/' : '/atlas/', current: /^\/(es\/)?atlas(\/|$)/.test(location.pathname) },
    { name: t.widget, href: es ? '/es/widget/' : '/widget/' },
    { name: t.about, href: '/about/' },
    { name: t.methodology, href: es ? '/metodologia/' : '/methodology/' },
    { name: t.privacy, href: es ? '/privacidad/' : '/privacy/' },
    { name: t.terms, href: es ? '/terminos/' : '/terms/' },
    { name: t.feature, href: es ? '/anunciate/' : '/feature-your-business/' },
  ];

  const focusSearch = (event) => {
    if (!onHome) return;
    const field = document.getElementById('crossing-search');
    if (!field) return;
    event.preventDefault();
    field.scrollIntoView({ block: 'center' });
    field.focus();
  };

  const iconButton = 'inline-flex h-11 w-11 items-center justify-center rounded-full text-slate-700 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 dark:text-slate-200 dark:hover:bg-slate-800';
  const langButton = (active) => `min-h-11 min-w-10 rounded-md px-2 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 ${active
    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
    : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'}`;
  // Five tabs share the width: on a 320 px phone each gets 64 px, so the label uses all of it there.
  const tabClass = (current) => `flex h-16 min-w-0 flex-col items-center justify-center gap-0.5 px-1 text-[11px] leading-tight max-[359px]:px-0 max-[359px]:text-[10px] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-emerald-600 ${current
    ? 'font-bold text-emerald-800 dark:text-emerald-300'
    : 'font-medium text-slate-600 dark:text-slate-300'}`;

  return (
    <div className={`min-h-screen ${isDark ? 'bp-shell bp-shell-dark text-slate-100' : 'bp-shell text-slate-900'}`}>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-100 focus:bg-white focus:text-slate-900 focus:px-4 focus:py-2 focus:rounded-lg focus:shadow-lg focus:text-sm focus:font-medium"
      >
        {t.skip}
      </a>

      <header className="sticky top-0 z-40 w-screen max-w-full border-b border-slate-200 bg-white/95 backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/95">
        <div className="mx-auto flex h-14 max-w-[1200px] items-center gap-1 px-2 sm:px-4">
          <Link to={spanishHome ? `/es/${location.search}` : '/'} aria-label={t.home} className="flex min-h-11 shrink-0 items-center gap-2 rounded-md pl-1 pr-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600">
            <BorderPulseLogo size={28} />
            <span className="hidden text-base font-bold tracking-tight text-slate-900 min-[360px]:inline dark:text-white">BorderPulse</span>
          </Link>

          <nav aria-label={t.main} className="ml-3 hidden items-center gap-0.5 lg:flex">
            {sections.map((item) => (
              <Link
                key={item.key}
                to={item.href}
                aria-current={item.current ? 'page' : undefined}
                className={`inline-flex min-h-11 items-center rounded-md px-3 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 ${item.current
                  ? 'font-semibold text-emerald-800 dark:text-emerald-300'
                  : 'font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'}`}
              >
                {item.name}
              </Link>
            ))}
          </nav>

          <div className="ml-auto flex shrink-0 items-center gap-0.5">
            {myCrossing && (
              <Link
                to={myCrossingHref}
                onClick={() => track('my-crossing-open', { slug: myCrossing.slug, source: 'header' })}
                className="mr-1 hidden min-h-11 max-w-[220px] items-center gap-1.5 rounded-full border border-slate-300 px-3 text-sm font-semibold text-slate-900 hover:bg-slate-50 xl:inline-flex dark:border-slate-600 dark:text-white dark:hover:bg-slate-800"
              >
                <Star className="h-4 w-4 shrink-0 fill-amber-400 text-amber-500" aria-hidden="true" />
                <span className="truncate">{myCrossing.name || t.mine}</span>
              </Link>
            )}
            <Link to={`${homePath}#find`} onClick={focusSearch} aria-label={t.search} className={iconButton}>
              <Search className="h-5 w-5" aria-hidden="true" />
            </Link>
            <div className="flex items-center rounded-lg border border-slate-200 p-0.5 dark:border-slate-700">
              <button type="button" onClick={() => changeLanguage('en')} className={langButton(language === 'en')} aria-label="EN, Switch to English" aria-pressed={language === 'en'}>EN</button>
              <button type="button" onClick={() => changeLanguage('es')} className={langButton(language === 'es')} aria-label="ES, Cambiar a español" aria-pressed={language === 'es'}>ES</button>
            </div>
            <button type="button" onClick={toggleTheme} className={iconButton} aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}>
              {isDark ? <Sun className="h-4 w-4" aria-hidden="true" /> : <Moon className="h-4 w-4" aria-hidden="true" />}
            </button>
          </div>
        </div>
      </header>

      {/* Chrome reopens a page at the element that was on screen when it was reloaded, found again
          through a saved CSS path. On Back it resolves that path while the page being left is still
          on screen, so a path that starts at the shared #main-content can match a look-alike there
          (a reloaded crossing page came back 1,000 px down). An id per page scopes each saved path
          to its own page; the wrapper has no box of its own. */}
      {/* At least one screen tall: while a page is still loading, the footer stays below the fold
          instead of showing and then jumping down (measured as a 0.4 to 0.5 layout shift on every page). */}
      <main id="main-content" tabIndex={-1} className="min-h-screen overflow-auto">
        <div id={pageId} className="contents">{children}</div>
      </main>

      {/* Footer: source, every city report, site pages. Clears the tab bar on phones. */}
      <footer className="border-t border-slate-200 bg-white/70 pb-20 lg:pb-0 dark:border-slate-800 dark:bg-slate-950/60">
        <div className="mx-auto max-w-[1200px] space-y-3 px-4 py-5 text-xs text-slate-600 dark:text-slate-300">
          <p>
            {t.source}{' '}
            <Link to={es ? '/metodologia/' : '/methodology/'} className="font-medium text-emerald-800 underline underline-offset-2 dark:text-emerald-300">
              {t.methodology}
            </Link>
          </p>
          <p>{t.independent}</p>
          <p className="flex flex-wrap items-center gap-x-1 gap-y-0">
            <span className="mr-1 font-semibold text-slate-800 dark:text-slate-100">{t.cityReports}:</span>
            {REPORT_CITY_LINKS.map((city) => (
              <Link key={city.id} to={`${cityBase}/${city.id}/`} className="inline-flex min-h-9 items-center px-1.5 underline-offset-2 hover:text-slate-900 hover:underline dark:hover:text-white">
                {city.name}
              </Link>
            ))}
          </p>
          <p className="flex flex-wrap items-center gap-x-1 gap-y-0">
            <span className="mr-1 font-semibold text-slate-800 dark:text-slate-100">{t.site}:</span>
            {[
              { name: t.bestLong, href: '/best-time/' },
              { name: t.flips, href: '/lane-flip/' },
              { name: t.atlas, href: es ? '/es/atlas/' : '/atlas/' },
              { name: t.guides, href: '/blog/' },
              { name: t.widget, href: es ? '/es/widget/' : '/widget/' },
              { name: t.feature, href: es ? '/anunciate/' : '/feature-your-business/' },
              { name: t.about, href: '/about/' },
              { name: t.contact, href: '/about/#contact' },
            ].map((item) => (
              <Link key={item.href} to={item.href} className="inline-flex min-h-9 items-center px-1.5 underline-offset-2 hover:text-slate-900 hover:underline dark:hover:text-white">
                {item.name}
              </Link>
            ))}
          </p>
          <p className="flex flex-wrap items-center gap-x-1 gap-y-0">
            <span className="mr-1 font-semibold text-slate-800 dark:text-slate-100">{t.legal}:</span>
            {[
              { name: t.privacy, href: es ? '/privacidad/' : '/privacy/' },
              ...(onHome ? [{ name: es ? 'Privacidad de datos de salud' : 'Consumer health data privacy', href: es ? '/privacidad/#health-data' : '/privacy/#health-data' }] : []),
              { name: t.terms, href: es ? '/terminos/' : '/terms/' },
              { name: t.disclosures, href: es ? '/avisos/' : '/disclosures/' },
              { name: t.accessibility, href: es ? '/accesibilidad/' : '/accessibility/' },
              { name: t.doNotSell, href: es ? '/privacidad/#do-not-sell' : '/privacy/#do-not-sell' },
            ].map((item) => (
              <Link key={item.href} to={item.href} className="inline-flex min-h-9 items-center px-1.5 underline-offset-2 hover:text-slate-900 hover:underline dark:hover:text-white">
                {item.name}
              </Link>
            ))}
          </p>
          <p>© {new Date().getFullYear()} BorderPulse · {t.operator}</p>
        </div>
      </footer>

      {/* Phones and tablets: the places people go, within thumb reach. */}
      <div className="fixed inset-x-0 bottom-0 z-40 lg:hidden">
        <nav aria-label={t.tabs} className="grid grid-cols-5 border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] dark:border-slate-800 dark:bg-slate-950">
          <Link to={sections[0].href} aria-current={sections[0].current ? 'page' : undefined} className={tabClass(sections[0].current)}>
            <WaitsIcon className="h-[22px] w-[22px]" />
            <span className="max-w-full truncate">{t.waits}</span>
          </Link>
          <Link
            to={myCrossingHref}
            aria-current={onMyCrossing ? 'page' : undefined}
            onClick={() => { if (myCrossing) track('my-crossing-open', { slug: myCrossing.slug, source: 'tab' }); }}
            className={tabClass(onMyCrossing)}
          >
            <Star className={`h-[22px] w-[22px] ${myCrossing ? 'fill-amber-400 text-amber-500' : ''}`} aria-hidden="true" />
            <span className="max-w-full truncate">{t.mine}</span>
          </Link>
          <Link to={sections[1].href} aria-current={sections[1].current ? 'page' : undefined} className={tabClass(sections[1].current)}>
            <Building2 className="h-[22px] w-[22px]" aria-hidden="true" />
            <span className="max-w-full truncate">{t.cities}</span>
          </Link>
          <Link to={sections[2].href} aria-current={sections[2].current ? 'page' : undefined} className={tabClass(sections[2].current)}>
            <BookOpen className="h-[22px] w-[22px]" aria-hidden="true" />
            <span className="max-w-full truncate">{t.guides}</span>
          </Link>
          <button
            ref={menuButton}
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-label={menuOpen ? t.closeMenu : t.openMenu}
            aria-expanded={menuOpen}
            aria-controls={menuOpen ? 'mobile-navigation' : undefined}
            className={tabClass(menuOpen)}
          >
            {menuOpen ? <X className="h-[22px] w-[22px]" aria-hidden="true" /> : <Menu className="h-[22px] w-[22px]" aria-hidden="true" />}
            <span className="max-w-full truncate">{t.menu}</span>
          </button>
        </nav>
        {menuOpen && (
          <nav
            id="mobile-navigation"
            aria-label={t.main}
            className="bp-panel-enter absolute inset-x-0 bottom-full max-h-[62vh] overflow-y-auto border-t border-slate-200 bg-white px-3 py-2 shadow-[0_-8px_24px_rgba(15,23,42,0.12)] dark:border-slate-800 dark:bg-slate-950"
          >
            <div className="grid grid-cols-2 gap-x-2">
              {[...sections, ...secondary].map((item) => (
                <Link
                  key={item.href}
                  to={item.href}
                  onClick={() => setMenuOpen(false)}
                  aria-current={item.current ? 'page' : undefined}
                  className={`flex min-h-11 items-center rounded-lg px-3 text-sm ${item.current
                    ? 'bg-emerald-50 font-semibold text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300'
                    : 'font-medium text-slate-800 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'}`}
                >
                  {item.name}
                </Link>
              ))}
            </div>
          </nav>
        )}
      </div>
    </div>
  );
}
