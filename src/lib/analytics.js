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
//   direction-toggle    northbound vs southbound demand
//   region-filter       which border section people care about
//   crossing-open       the conversion, with source=card|popular|borderline
//   best-time-open      historical-planning intent vs live-wait intent
//   borderline-select   whether the border visualization is actually used
//   favorite-toggle     repeat-use signal (commuters vs one-off visitors)
//   show-all-crossings  whether the mobile collapse hides too much
//   compare-open        San Ysidro decision-panel click; slug and source only
//   compare-feedback    stated usefulness of a pair; answer=yes|no|still-deciding
//   wait-forecast-view  next-hour call seen (>=50% on screen); slug, direction=rising|easing
//   wait-forecast-expand "How accurate is this?" opened; slug, direction
//
// Distribution:
//   embed-copy          distribution / backlink funnel
//   share-status        viral / WhatsApp distribution
//   crossing-share      crossing-page distribution; method=native|copy|whatsapp
//   compare-share       comparison-page distribution; method=copy|whatsapp
//   blog-share          guide distribution; slug and method=copy|whatsapp
//   blog-to-waits       guide reader opening current waits; crossing + placement=top for the in-guide links
//
// Sponsors:
//   sponsor-click       sponsor id, placement (crossing-<slug> | guide-<slug>), action=site|whatsapp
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
//   ad-slot-diagnostic  slot=dashboard-native; state=script-ready|script-error|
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
