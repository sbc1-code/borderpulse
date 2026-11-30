import React, { useEffect, useState, useCallback, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { BookOpen, Menu, X, Moon, Sun, Clock3, MapPin } from 'lucide-react';
import { Button } from '@/components/ui/button';
import BorderPulseLogo from '@/components/BorderPulseLogo';
import { themeValue, readStorage, writeStorage } from '@/lib/browserStorage';
import { usePersistentLanguage } from '@/lib/useLanguage';
import { normalizeLane, withLane } from '@/lib/laneContext';

function LaneIcon({ className }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M4 7h16M4 12h10M4 17h16" />
    </svg>
  );
}

function GlobeIcon({ className }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M3.6 9h16.8M3.6 15h16.8M12 3a13 13 0 0 0 0 18M12 3a13 13 0 0 1 0 18" />
    </svg>
  );
}

export default function Layout({ children }) {
  const location = useLocation();
  const navigate = useNavigate();
  const storedLanguage = usePersistentLanguage();
  const spanishHome = /^\/es\/?$/.test(location.pathname);
  const spanishCrossing = /^\/cruce\/[^/]+\/?$/.test(location.pathname);
  const spanishAtlas = /^\/es\/atlas\/?$/.test(location.pathname);
  const spanishWidget = /^\/es\/widget\/?$/.test(location.pathname);
  const language = spanishHome || spanishCrossing || spanishAtlas || spanishWidget ? 'es' : storedLanguage;
  useEffect(() => {
    if (!spanishHome) return;
    writeStorage('borderPulse_language', 'es');
    window.dispatchEvent(new StorageEvent('storage', { key: 'borderPulse_language', newValue: 'es' }));
  }, [spanishHome]);
  const [theme, setTheme] = useState(() => themeValue(readStorage('borderPulse_theme')));
  const [mobileOpen, setMobileOpen] = useState(false);
  const menuButton = useRef(null);

  const applyTheme = useCallback((t) => {
    if (typeof document === 'undefined') return;
    document.documentElement.classList.toggle('dark', t === 'dark');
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
      /^\/(methodology|metodologia|privacy|privacidad|feature-your-business|anunciate|es|atlas|es\/atlas|widget|es\/widget)\/?$/.test(location.pathname);
    if (pageOwnsLanguage) return;
    document.documentElement.lang = language;
  }, [language, location.pathname]);

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    writeStorage('borderPulse_theme', next);
  };

  const changeLanguage = (lang) => {
    writeStorage('borderPulse_language', lang);
    window.dispatchEvent(new StorageEvent('storage', { key: 'borderPulse_language', newValue: lang }));
    if (lang === 'en' && spanishHome) navigate({ pathname: '/', search: location.search, hash: location.hash });
    if (lang === 'en' && spanishCrossing) {
      navigate({
        pathname: location.pathname.replace(/^\/cruce/, '/crossing'),
        search: location.search,
        hash: location.hash,
      });
    }
    if (lang === 'en' && spanishAtlas) navigate({ pathname: '/atlas/', search: location.search, hash: location.hash });
    if (lang === 'es' && /^\/atlas\/?$/.test(location.pathname)) navigate({ pathname: '/es/atlas/', search: location.search, hash: location.hash });
    if (lang === 'en' && spanishWidget) navigate({ pathname: '/widget/', search: location.search, hash: location.hash });
    if (lang === 'es' && /^\/widget\/?$/.test(location.pathname)) navigate({ pathname: '/es/widget/', search: location.search, hash: location.hash });
  };

  const nav = [
    {
      name: language === 'en' ? 'Crossings' : 'Cruces',
      href: withLane(`${spanishHome ? '/es/' : '/'}?area=all`, normalizeLane(new URLSearchParams(location.search).get('lane'))),
      icon: MapPin,
      current: location.pathname === '/' || /^\/es\/?$/.test(location.pathname) || location.pathname.startsWith('/corridor/'),
    },
    {
      name: 'Atlas',
      href: language === 'es' ? '/es/atlas/' : '/atlas/',
      icon: GlobeIcon,
      current: /^\/(es\/)?atlas(\/|$)/.test(location.pathname),
    },
    {
      name: 'Blog',
      href: '/blog/',
      icon: BookOpen,
      current: location.pathname.startsWith('/blog'),
    },
    {
      name: language === 'en' ? 'Best time' : 'Mejor hora',
      href: '/best-time/',
      icon: Clock3,
      current: location.pathname.startsWith('/best-time'),
    },
    {
      name: language === 'en' ? 'Lane flips' : 'Carril rápido',
      href: '/lane-flip/',
      icon: LaneIcon,
      current: location.pathname.startsWith('/lane-flip'),
    },
  ];

  const isDark = theme === 'dark';
  const bgShell = isDark ? 'bp-shell bp-shell-dark' : 'bp-shell';
  const sidebarClasses = isDark
    ? 'bg-gray-900/80 border-gray-800'
    : 'bg-white/80 border-slate-200';
  const textClass = isDark ? 'text-slate-100' : 'text-slate-900';

  return (
    <div className={`min-h-screen ${bgShell} ${textClass}`}>
      {/* Skip to content - accessibility */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-100 focus:bg-white focus:text-slate-900 focus:px-4 focus:py-2 focus:rounded-lg focus:shadow-lg focus:text-sm focus:font-medium"
      >
        {language === 'en' ? 'Skip to content' : 'Ir al contenido'}
      </a>
      {/* Mobile header */}
      <header onKeyDown={event => {
        if (event.key === 'Escape' && mobileOpen) {
          setMobileOpen(false);
          menuButton.current?.focus();
        }
      }} className={`lg:hidden w-screen max-w-full ${isDark ? 'bg-gray-900/80 border-gray-800' : 'bg-white/80 border-slate-200'} backdrop-blur-md border-b sticky top-0 z-40`}>
        <div className="flex items-center justify-between px-4 py-3">
          <Link to={spanishHome ? `/es/${location.search}` : "/"} aria-label="Border Pulse home" className="flex min-h-11 min-w-11 items-center gap-2 rounded-md">
            <BorderPulseLogo size={32} />
            <span className={`hidden truncate text-base font-bold sm:inline sm:text-lg ${isDark ? 'text-white' : 'text-slate-900'}`}>
              Border Pulse
            </span>
          </Link>
          <div className="flex shrink-0 items-center gap-1">
            <div className={`flex items-center ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-slate-200'} border rounded-lg p-0.5`}>
              <Button variant={language === 'en' ? 'default' : 'ghost'} size="sm" onClick={() => changeLanguage('en')} className="min-h-11 min-w-11 px-2 text-sm" aria-label="EN, Switch to English" aria-pressed={language === 'en'}>EN</Button>
              <Button variant={language === 'es' ? 'default' : 'ghost'} size="sm" onClick={() => changeLanguage('es')} className="min-h-11 min-w-11 px-2 text-sm" aria-label="ES, Cambiar a español" aria-pressed={language === 'es'}>ES</Button>
            </div>
            <Button variant="ghost" size="icon" onClick={toggleTheme} className="min-h-11 min-w-11 rounded-full" aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}>
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </Button>
            <Button ref={menuButton} variant="ghost" size="icon" onClick={() => setMobileOpen((v) => !v)} className="min-h-11 min-w-11 rounded-full" aria-label={mobileOpen ? (language === 'es' ? 'Cerrar menú' : 'Close menu') : (language === 'es' ? 'Abrir menú' : 'Open menu')} aria-expanded={mobileOpen} aria-controls={mobileOpen ? 'mobile-navigation' : undefined}>
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </Button>
          </div>
        </div>
        {mobileOpen && (
          <nav id="mobile-navigation" aria-label={language === 'en' ? 'Main navigation' : 'Navegación principal'} className={`border-t ${isDark ? 'border-gray-800 bg-gray-900' : 'border-slate-200 bg-white'} px-4 py-2 space-y-1`}>
            {nav.map((item) => (
              <Link
                key={item.name}
                to={item.href}
                onClick={() => setMobileOpen(false)}
                aria-current={item.current ? 'page' : undefined}
                className={`flex min-h-11 items-center gap-3 px-3 py-2 rounded-lg ${item.current ? isDark ? 'bg-emerald-900/30 text-emerald-300' : 'bg-emerald-50 text-emerald-800' : isDark ? 'text-slate-300 hover:bg-gray-800' : 'text-slate-700 hover:bg-slate-100'}`}
              >
                <item.icon className="w-5 h-5" />
                {item.name}
              </Link>
            ))}
          </nav>
        )}
      </header>

      <div className="lg:flex min-h-screen">
        <aside aria-label={language === 'en' ? 'Site navigation' : 'Navegación del sitio'} className={`hidden lg:flex w-60 shrink-0 ${sidebarClasses} backdrop-blur-md border-r flex-col`}>
          <div className={`p-5 border-b ${isDark ? 'border-gray-800' : 'border-slate-200'}`}>
            <Link to={spanishHome ? `/es/${location.search}` : "/"} className="flex items-center gap-3">
              <BorderPulseLogo size={40} />
              <div>
                {/* Not an <h1>: the sidebar is `hidden lg:flex` but stays in
                    the DOM at every width, so a heading here gave every page a
                    second h1 (including on mobile). The wrapping <Link>
                    supplies the accessible name. */}
                <span className={`block text-lg font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                  Border Pulse
                </span>
                <p className={`text-[11px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  {language === 'en' ? 'Border wait times' : 'Tiempos de espera'}
                </p>
              </div>
            </Link>
            {/* Language toggle in the sidebar header so it's always visible
                regardless of viewport / sidebar scroll. Mirrors the mobile
                header. The bottom-of-sidebar version was below the fold
                on tall pages. */}
            <div className="mt-3 flex items-center gap-2">
              <div className={`flex items-center ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-slate-200'} border rounded-lg p-0.5`}>
                <Button variant={language === 'en' ? 'default' : 'ghost'} size="sm" onClick={() => changeLanguage('en')} className="min-h-11 min-w-11 px-2 text-sm" aria-label="EN, Switch to English" aria-pressed={language === 'en'}>EN</Button>
                <Button variant={language === 'es' ? 'default' : 'ghost'} size="sm" onClick={() => changeLanguage('es')} className="min-h-11 min-w-11 px-2 text-sm" aria-label="ES, Cambiar a español" aria-pressed={language === 'es'}>ES</Button>
              </div>
              <Button variant="ghost" size="icon" onClick={toggleTheme} className="min-h-11 min-w-11 rounded-full" aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}>
                {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </Button>
            </div>
          </div>
          <nav aria-label={language === 'en' ? 'Main navigation' : 'Navegación principal'} className="flex-1 p-3 space-y-1">
            {nav.map((item) => (
              <Link
                key={item.name}
                to={item.href}
                aria-current={item.current ? 'page' : undefined}
                className={`flex min-h-11 items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium ${item.current
                  ? isDark ? 'bg-emerald-900/30 text-emerald-300' : 'bg-emerald-50 text-emerald-800'
                  : isDark ? 'text-slate-300 hover:bg-gray-800/60' : 'text-slate-700 hover:bg-slate-100'}`}
              >
                <item.icon className="w-4 h-4" />
                {item.name}
              </Link>
            ))}
          </nav>
        </aside>
        <main id="main-content" tabIndex={-1} className="flex-1 overflow-auto">{children}</main>
      </div>

      {/* Footer (all viewports) */}
      <footer className={`border-t ${isDark ? 'border-gray-800 bg-gray-900/60' : 'border-slate-200 bg-white/60'} backdrop-blur-xs`}>
        <div className="max-w-[1600px] mx-auto px-4 py-3 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300">
          <div className="flex items-center gap-2 flex-wrap justify-center sm:justify-start">
            <span>
              {language === 'en' ? 'Data: U.S. Customs and Border Protection' : 'Datos: Aduanas y Protección Fronteriza EE.UU.'}
            </span>
            <span>·</span>
            <Link to="/best-time/" className="hover:text-slate-900 dark:hover:text-white transition-colors">
              {language === 'en' ? 'Best time to cross' : 'Mejor hora para cruzar'}
            </Link>
            <Link to="/lane-flip/" className="hover:text-slate-900 dark:hover:text-white transition-colors">
              {language === 'en' ? 'Lane flips' : 'Carril rápido'}
            </Link>
            <Link to="/about/" className="hover:text-slate-900 dark:hover:text-white transition-colors">
              {language === 'en' ? 'About' : 'Acerca de'}
            </Link>
            <Link
              to={language === 'es' ? '/ciudad/tijuana/' : '/city/tijuana/'}
              className="hover:text-slate-900 dark:hover:text-white transition-colors"
            >
              {language === 'es' ? 'Ciudades' : 'Cities'}
            </Link>
            <Link
              to={language === 'es' ? '/anunciate/' : '/feature-your-business/'}
              className="hover:text-slate-900 dark:hover:text-white transition-colors"
            >
              {language === 'es' ? 'Anuncia tu negocio' : 'Feature your business'}
            </Link>
            <Link
              to={language === 'es' ? '/es/widget/' : '/widget/'}
              className="hover:text-slate-900 dark:hover:text-white transition-colors"
            >
              {language === 'es' ? 'Widget gratis' : 'Free widget'}
            </Link>
            <span>·</span>
            <Link
              to={language === 'es' ? '/metodologia/' : '/methodology/'}
              className="hover:text-slate-900 dark:hover:text-white transition-colors"
            >
              {language === 'es' ? 'Metodología' : 'Methodology'}
            </Link>
          </div>
          <span>© {new Date().getFullYear()} Border Pulse</span>
        </div>
      </footer>
    </div>
  );
}
