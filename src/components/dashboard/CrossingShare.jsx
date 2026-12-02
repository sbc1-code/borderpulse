import React, { useState, useLayoutEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Copy, Facebook, MessageCircle, Share2 } from 'lucide-react';
import { DEFAULT_LANE, laneLabel, withLane } from '@/lib/laneContext';
import { track } from '@/lib/analytics';
import { facebookHref, shareLink, whatsappHref } from '@/lib/shareLink';

// Shared look for the action row, so the page's own tiles match.
const TILE_BASE = 'flex h-14 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl border px-1 text-center text-xs font-semibold leading-tight focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600';
export const ACTION_TILE = `${TILE_BASE} border-slate-300 bg-white text-slate-900 hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800`;
export const ACTION_TILE_PRIMARY = `${TILE_BASE} border-emerald-800 bg-emerald-800 text-white hover:bg-emerald-900 dark:border-emerald-600 dark:bg-emerald-700`;
export const ACTION_TEXT = 'inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-slate-700 underline underline-offset-4 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white';

const getShareApi = () => {
  try {
    if (typeof navigator === 'undefined') return null;
    const fn = navigator.share;
    return typeof fn === 'function' ? fn.bind(navigator) : null;
  } catch {
    return null;
  }
};

const getClipboardWriteText = () => {
  try {
    if (typeof navigator === 'undefined') return null;
    const clip = navigator.clipboard;
    if (!clip) return null;
    const fn = clip.writeText;
    return typeof fn === 'function' ? fn.bind(clip) : null;
  } catch {
    return null;
  }
};

// The row of actions under the live answer: WhatsApp first, then the phone's
// own share sheet, with Facebook and copy as text actions. Each channel gets
// its own /s/ link (src/lib/shareLink.js), whose preview shows the current
// wait and whose visits arrive tagged with the channel in Umami. `summary` is the message with
// the wait in it (src/lib/shareText.js); without one the plain invitation is
// sent, so a lane with no report never shares a number.
// `leading`, `trailing` and `secondary` let the page put its own controls
// (save, map, embed) in the same row without this component knowing them.
export default function CrossingShare({
  name, slug, language = 'en', lane = DEFAULT_LANE, crossingBase = '/crossing',
  summary = null, leading = null, trailing = null, secondary = null, planLink = true,
}) {
  const es = language === 'es';
  const [status, setStatus] = useState('');
  const base = crossingBase === '/cruce' ? '/cruce' : '/crossing';
  const url = `https://borderpulse.com${withLane(`${base}/${slug}/`, lane)}`;
  const linkFor = (channel) => shareLink({ slug, lane, language: base === '/cruce' ? 'es' : language, channel });
  const text = summary || (es
    ? `Consulta los tiempos de espera y horarios de ${name} (${laneLabel(lane, language)}) en BorderPulse.`
    : `Check ${name} (${laneLabel(lane, language)}) wait times and crossing hours on BorderPulse.`);

  const contextKey = `${slug}|${lane}|${language}|${name}|${url}|${text}`;
  const contextTokenRef = useRef(null);
  const pendingRef = useRef(false);

  useLayoutEffect(() => {
    const token = {};
    contextTokenRef.current = token;
    pendingRef.current = false;
    setStatus('');

    return () => {
      contextTokenRef.current = null;
      pendingRef.current = false;
    };
  }, [contextKey]);

  const performCopy = async (activeToken, targetUrl, isEs, targetSlug) => {
    try {
      const writeText = getClipboardWriteText();
      if (!writeText) {
        throw new Error('Clipboard API unavailable');
      }
      await writeText(targetUrl);
      if (contextTokenRef.current !== activeToken) return;
      setStatus(isEs ? 'Enlace copiado.' : 'Link copied.');
      track('crossing-share', { slug: targetSlug, method: 'copy' });
    } catch {
      if (contextTokenRef.current !== activeToken) return;
      setStatus(isEs ? 'Copia el enlace desde la barra de direcciones.' : 'Copy the link from your address bar.');
    }
  };

  const copy = async () => {
    if (pendingRef.current) return;
    const activeToken = contextTokenRef.current;
    if (!activeToken) return;
    pendingRef.current = true;
    try {
      await performCopy(activeToken, linkFor('copy'), es, slug);
    } finally {
      if (contextTokenRef.current === activeToken) {
        pendingRef.current = false;
      }
    }
  };

  const share = async () => {
    if (pendingRef.current) return;
    const activeToken = contextTokenRef.current;
    if (!activeToken) return;
    pendingRef.current = true;

    try {
      const shareFn = getShareApi();
      if (!shareFn) {
        await performCopy(activeToken, linkFor('copy'), es, slug);
        return;
      }
      try {
        await shareFn({ title: `${name} | BorderPulse`, text, url: linkFor('native') });
        if (contextTokenRef.current !== activeToken) return;
        setStatus('');
        track('crossing-share', { slug, method: 'native' });
      } catch (error) {
        if (contextTokenRef.current !== activeToken) return;
        if (error?.name !== 'AbortError') {
          await performCopy(activeToken, linkFor('copy'), es, slug);
        }
      }
    } catch {
      if (contextTokenRef.current === activeToken) {
        await performCopy(activeToken, linkFor('copy'), es, slug);
      }
    } finally {
      if (contextTokenRef.current === activeToken) {
        pendingRef.current = false;
      }
    }
  };

  return (
    <section aria-label={es ? 'Comparte este cruce' : 'Share this crossing'}>
      <div className="flex gap-2">
        {leading}
        <a
          href={whatsappHref(text, linkFor('whatsapp'))}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => track('crossing-share', { slug, method: 'whatsapp' })}
          className={ACTION_TILE}
        >
          <MessageCircle aria-hidden="true" className="h-5 w-5" />WhatsApp
        </a>
        <button type="button" onClick={share} className={ACTION_TILE}>
          <Share2 aria-hidden="true" className="h-5 w-5" />{es ? 'Compartir' : 'Share'}
        </button>
        {trailing}
      </div>
      <div className="mt-1 flex flex-wrap items-center gap-x-4">
        <button type="button" onClick={copy} className={ACTION_TEXT}>
          <Copy aria-hidden="true" className="h-4 w-4" />{es ? 'Copiar enlace' : 'Copy link'}
        </button>
        <a
          href={facebookHref(linkFor('facebook'))}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => track('crossing-share', { slug, method: 'facebook' })}
          className={ACTION_TEXT}
        >
          <Facebook aria-hidden="true" className="h-4 w-4" />Facebook
        </a>
        {secondary}
      </div>
      <p role="status" className="text-xs text-slate-600 empty:hidden dark:text-slate-300">{status}</p>
      {planLink && (
        <Link to={withLane(`/best-time/${slug}/`, lane)} onClick={() => track('best-time-open', { slug, source: 'crossing-share' })} className="mt-1 inline-flex min-h-11 items-center gap-2 text-sm font-medium text-emerald-800 underline underline-offset-4 dark:text-emerald-300">
          {es ? `Planea tu cruce por ${name}` : `Plan your crossing at ${name}`}<ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0" />
        </Link>
      )}
    </section>
  );
}
