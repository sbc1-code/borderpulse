import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Smartphone, X } from 'lucide-react';
import { canPromptInstall, installPlatform, isStandalone, onInstallAvailability, promptInstall } from '@/lib/installPrompt';
import { track } from '@/lib/analytics';

const DISMISS_KEY = 'borderPulse_installDismissed';
const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

function isDismissed() {
  try {
    const raw = localStorage.getItem(DISMISS_KEY);
    if (!raw) return false;
    return Date.now() - Number(raw) < THIRTY_DAYS_MS;
  } catch {
    return false;
  }
}

function setDismissed() {
  try {
    localStorage.setItem(DISMISS_KEY, String(Date.now()));
  } catch {
    // Private browsing or storage full
  }
}

const COPY = {
  en: {
    title: 'Your crossing, one tap away',
    add: 'Add Border Pulse to your home screen.',
    ios: 'Tap Share in your browser, then Add to Home Screen.',
    button: 'Add',
    later: 'Not now',
    dismiss: 'Dismiss',
  },
  es: {
    title: 'Tu cruce a un toque',
    add: 'Agrega Border Pulse a tu pantalla de inicio.',
    ios: 'Toca Compartir en tu navegador y luego Agregar a inicio.',
    button: 'Agregar',
    later: 'Ahora no',
    dismiss: 'Cerrar',
  },
};

/**
 * InstallPrompt: the card that offers the home-screen shortcut.
 *
 * Android and desktop Chrome get a one-tap Add button (the browser's own
 * install dialog). iPhone and iPad get the two manual steps, because Safari
 * has no install event; until this card they never saw an offer at all.
 * `ready` lets a page hold the card until the moment it makes sense (right
 * after someone saves their crossing). Hidden for 30 days after a dismissal
 * or an install, and never shown inside the installed app.
 */
export default function InstallPrompt({ language = 'en', ready = true }) {
  const platform = useRef(installPlatform());
  const [available, setAvailable] = useState(() => canPromptInstall());
  const [hidden, setHidden] = useState(() => isStandalone() || isDismissed());
  const viewed = useRef(false);

  useEffect(() => onInstallAvailability(() => setAvailable(canPromptInstall())), []);

  const ios = platform.current === 'ios';
  const visible = ready && !hidden && (available || ios);

  useEffect(() => {
    if (!visible || viewed.current) return;
    viewed.current = true;
    track('install-prompt-view', { platform: platform.current });
  }, [visible]);

  const handleInstall = useCallback(async () => {
    const outcome = await promptInstall();
    setHidden(true);
    setDismissed();
    track(outcome === 'accepted' ? 'install-prompt-accept' : 'install-prompt-dismiss', { platform: platform.current });
  }, []);

  const handleDismiss = useCallback(() => {
    setHidden(true);
    setDismissed();
    track('install-prompt-dismiss', { platform: platform.current });
  }, []);

  if (!visible) return null;
  const t = COPY[language === 'es' ? 'es' : 'en'];

  return (
    <div data-testid="install-prompt" className="mt-3 flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-3 py-2.5 dark:border-slate-700 dark:bg-slate-900">
      <Smartphone aria-hidden="true" className="h-5 w-5 shrink-0 text-emerald-800 dark:text-emerald-300" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-slate-900 dark:text-white">{t.title}</p>
        <p className="text-xs leading-5 text-slate-600 dark:text-slate-300">{ios && !available ? t.ios : t.add}</p>
      </div>
      {available ? (
        <button type="button" onClick={handleInstall} className="inline-flex min-h-11 shrink-0 items-center rounded-full bg-emerald-800 px-4 text-sm font-semibold text-white hover:bg-emerald-900">
          {t.button}
        </button>
      ) : (
        <button type="button" onClick={handleDismiss} className="inline-flex min-h-11 shrink-0 items-center rounded-full border border-slate-300 px-3 text-sm font-medium text-slate-800 hover:bg-slate-50 dark:border-slate-600 dark:text-slate-100 dark:hover:bg-slate-800">
          {t.later}
        </button>
      )}
      {available && (
        <button type="button" onClick={handleDismiss} aria-label={t.dismiss} className="inline-flex h-11 w-9 shrink-0 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800">
          <X aria-hidden="true" className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
