// Share links for a crossing's live wait.
//
// A shared wait points at /s/<slug>/<v>, served by api/share.js. Link-preview
// bots (WhatsApp, Facebook, iMessage, Telegram...) get a small page whose
// preview title and image carry the wait at the moment they fetch it. People
// are redirected straight to the crossing page, tagged with UTM parameters so
// Umami's UTM report shows which channel each visit came from.
//
// <v> is a 15-minute bucket. Previews are cached by URL, so a link shared
// later gets a new bucket and a fresh preview instead of an old number.
//
// Pure functions only: the browser, the function and the tests share them.
import { DEFAULT_LANE, normalizeLane } from './laneContext.js';

export const SHARE_ORIGIN = 'https://borderpulse.com';
export const SHARE_BUCKET_MS = 15 * 60 * 1000;
export const SHARE_CHANNELS = ['whatsapp', 'facebook', 'native', 'copy', 'alert'];
export const SHARE_CAMPAIGN = 'crossing-wait';

const SLUG_RE = /^[a-z0-9][a-z0-9-]{0,80}$/;
const BUCKET_RE = /^[0-9a-z]{1,10}$/;

export function cleanSlug(value) {
  const slug = String(value || '').trim().toLowerCase();
  return SLUG_RE.test(slug) ? slug : null;
}

export function cleanChannel(value) {
  return SHARE_CHANNELS.includes(value) ? value : 'link';
}

export function cleanBucket(value) {
  const v = String(value || '').toLowerCase();
  return BUCKET_RE.test(v) ? v : null;
}

export function shareBucket(now = Date.now()) {
  return Math.floor(now / SHARE_BUCKET_MS).toString(36);
}

// The link that goes into the message.
export function shareLink({ slug, lane = DEFAULT_LANE, language = 'en', channel = 'link', now = Date.now() } = {}) {
  const clean = cleanSlug(slug);
  if (!clean) return SHARE_ORIGIN + '/';
  const url = new URL(`/s/${clean}/${shareBucket(now)}`, SHARE_ORIGIN);
  const l = normalizeLane(lane);
  if (l !== DEFAULT_LANE) url.searchParams.set('lane', l);
  if (language === 'es') url.searchParams.set('lang', 'es');
  url.searchParams.set('src', cleanChannel(channel));
  return url.toString();
}

// Where a person who opens the link lands.
export function shareDestination({ slug, lane = DEFAULT_LANE, language = 'en', channel = 'link' } = {}) {
  const clean = cleanSlug(slug);
  if (!clean) return SHARE_ORIGIN + '/';
  const base = language === 'es' ? '/cruce' : '/crossing';
  const url = new URL(`${base}/${clean}/`, SHARE_ORIGIN);
  const l = normalizeLane(lane);
  if (l !== DEFAULT_LANE) url.searchParams.set('lane', l);
  url.searchParams.set('utm_source', cleanChannel(channel));
  url.searchParams.set('utm_medium', 'share');
  url.searchParams.set('utm_campaign', SHARE_CAMPAIGN);
  return url.toString();
}

export function whatsappHref(text, url) {
  return `https://wa.me/?text=${encodeURIComponent(text ? `${text}\n${url}` : url)}`;
}

export function facebookHref(url) {
  return `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`;
}

// Link-preview fetchers. Anything else, search crawlers included, is treated
// as a person and redirected to the canonical crossing page.
// Apple's iMessage preview identifies as facebookexternalhit/Twitterbot.
const PREVIEW_BOTS = /whatsapp|facebookexternalhit|facebot|meta-externalagent|twitterbot|telegrambot|slackbot|linkedinbot|discordbot|skypeuripreview|pinterest|redditbot|embedly|vkshare|line\/|viber|iframely|outbrain|quora link preview|w3c_validator/i;

export function isPreviewBot(userAgent) {
  return PREVIEW_BOTS.test(String(userAgent || ''));
}

// A visit that came from a shared link: the source channel, or null.
export function shareArrival(search) {
  try {
    const q = new URLSearchParams(search || '');
    if (q.get('utm_medium') !== 'share' || q.get('utm_campaign') !== SHARE_CAMPAIGN) return null;
    return cleanChannel(q.get('utm_source'));
  } catch {
    return null;
  }
}
