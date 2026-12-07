// Thin wrapper around the Umami Cloud script already loaded in index.html.
// No new dependency, no cookies: Umami is cookieless by design. Every call is
// a no-op when Umami is absent (ad blockers, offline, or during prerender),
// so callers never need to guard.
//
// Usage: track('crossing-open', { slug, source })
//
// Pageviews are auto-tracked by the base script. These events cover what a
// pageview cannot show: which decisions people actually make on the dashboard.
// Keep this list accurate — it previously documented a `newsletter-subscribe`
// event that was never implemented.
//
// Decision funnel (#60):
//   region-filter       which border section people care about; region
//   corridor-filter     area menu on home; corridor id or "all"
//   crossing-open       the conversion; slug, source=directory|saved|card|popular|
//                       neighbors|atlas ("directory" is the by-city home list,
//                       "saved" the also-saved rows under My crossing,
//                       "neighbors" the other-crossings rows on a crossing page;
//                       "<source>-cameras" is a row's camera icon, which opens the
//                       crossing at #cameras)
//   best-time-open      historical-planning intent vs live-wait intent; slug,
//                       source=answer-card|crossing-share|card
//   borderline-select   whether the border visualization is actually used
//   favorite-toggle     repeat-use signal (commuters vs one-off visitors);
//                       action=add|remove, source=crossing-detail|atlas (none on home)
//   show-all-crossings  whether the mobile collapse in List view hides too much
//   compare-open        compare link under the other-crossings rows; slug,
//                       source=crossing-neighbors
//   compare-feedback    stated usefulness of a pair; answer=yes|no|still-deciding
//   wait-forecast-view  next-hour call seen (>=50% on screen); slug, direction=rising|easing
//   wait-forecast-expand "How accurate is this?" opened; slug, direction
//   city-to-waits       city report reader opening a crossing; city, crossing
//   camera-open         camera link opened; port, camera
//   atlas-corridor      corridor chosen on the Atlas; corridor
//   atlas-copy-link     Atlas corridor link copied; corridor
//
// Return visits (2026-11-30):
//   my-crossing-save    a crossing saved; slug, rank=first|also ("first" is the
//                       one home opens on), source=crossing|home
//   my-crossing-open    one tap back to the saved crossing; slug,
//                       source=tab|header|home (phone tab bar, desktop top bar,
//                       the card at the top of home)
//   install-prompt-view    "add to home screen" card shown; platform=ios|android|desktop
//   install-prompt-accept  the browser's install dialog accepted; platform
//   install-prompt-dismiss the card or the dialog dismissed; platform
//   app-installed       the browser reported an install; platform. Chrome and
//                       Edge only: Safari on iPhone has no install event. An
//                       installed app opens at /?source=pwa (public/manifest.json)
//
// Distribution:
//   embed-copy          distribution / backlink funnel; kind, slug, theme, lang,
//                       size, source=crossing-modal|guide
//   share-status        viral / WhatsApp distribution
//   crossing-share      crossing-page distribution; method=native|copy|whatsapp|facebook.
//                       Each channel shares its own /s/<slug>/<v>?src= link
//                       (src/lib/shareLink.js, api/share.js): link previews show
//                       the current wait, and visits land with utm_source=<channel>,
//                       utm_medium=share, utm_campaign=crossing-wait
//   share-arrival       a visit from one of those links; source=whatsapp|facebook|
//                       native|copy|alert|link, slug when it lands on a crossing
//   alert-share         WhatsApp share of a wait that just dropped; slug, lane
//   compare-share       comparison-page distribution; method=copy|whatsapp
//   blog-share          guide distribution; slug and method=copy|whatsapp
//   blog-to-waits       guide reader opening current waits; crossing + placement=top for the in-guide links
//   guide-open          guide link opened from a wait page; slug (the guide),
//                       source=crossing-plan|home-plan
//
// Sponsors:
//   sponsor-click       sponsor id, placement (crossing-<slug> | guide-<slug>), action=site|whatsapp
//   sponsor-checkout    open listing spot tapped; slot, placement=city (none on the sales page)
//   sponsor-contact     a business opens the sales email or the media kit; method=email|media-kit,
//                       source=advertise (the advertise page)
//
// Clinic requests (Juárez medical guides, src/components/blog/ClinicRequest.jsx):
//   clinic-request-start   first focus in the form; slug only
//   clinic-request-submit  valid form opened the email app; slug, treatment,
//                          timing, reply=email|whatsapp, method=mailto. Counts
//                          emails composed, not sent: leads are what reaches
//                          hello@borderpulse.com
//   clinic-request-copy    "copy the request" fallback used; slug only
//
// Wait alerts (src/components/dashboard/WaitAlert.jsx, api/alerts.js):
//   wait-alert-set        alert created; slug, lane, threshold, method=tab|push|email
//   wait-alert-fired      in-browser alert shown; slug, lane, threshold, method=tab
//   wait-alert-stop       alert stopped from the card; slug, lane, method
//   wait-alert-confirmed  (server) email alert confirmed; method, lane, threshold
//   wait-alert-sent       (server) one dispatch run; push and email counts
//
// Diagnostics (not audited ad-network statistics):
//   ad-slot-diagnostic  slot=dashboard-native|crossing-native|crossing-bottom|
//                       guide-native|city-native|page-native|bottom-banner
//                       (fixed list in scripts/test-ad-slot-diagnostics.mjs);
//                       state=script-ready|script-error|
//                       container-populated|slot-visible. At most once per
//                       state per mounted slot, including effect replays.
//                       DOM/geometry only, not impressions or revenue.
//
// No free-text is ever sent: slugs and enum values only, never a raw search
// query, so an accidental paste cannot land in analytics.
export function track(event, data) {
  if (typeof window === 'undefined' || !event) return;
  try {
    const u = window.umami;
    if (!u) return;
    if (typeof u.track === 'function') {
      data ? u.track(event, data) : u.track(event);
    } else if (typeof u === 'function') {
      // Legacy script signature.
      data ? u(event, data) : u(event);
    }
  } catch {
    // Analytics must never break a user interaction.
  }
}
