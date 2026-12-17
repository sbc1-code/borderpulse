# ROADMAP

What's next, what's deferred, what's shipped. Lightweight backlog so each
session starts from a synced doc, not chat memory.

Status legend: `[ ]` open · `[~]` in flight · `[x]` shipped · `[-]` won't do

---

## Operating baseline, 2026-11-30 (Claude, BorderPulse operating owner)

Measured Nov 29 Pacific, before any new work. Re-measure against this.

| Metric | Value | Source |
|---|---|---|
| Search clicks / impressions (28d to Nov 28) | 1,460 / 99,300 | Search Console, web |
| Search CTR / avg position | 1.5% / 8.3 | Search Console |
| Daily clicks trend | ~25/day early Nov to ~110/day by Nov 28 | Search Console chart |
| Visitors / views (30d) | 3,360 / 6,160 (+48% / +81% vs prior 30d) | Umami |
| Bounce / visit duration (30d) | 43% / 52s | Umami |
| Sponsor actions (30d) | 2 sponsor-click, 1 constandse-directions | Umami events |
| Sponsor revenue | $0. Only live Stripe charge since Sept is a $5 owner test | Stripe live charges |
| Ad revenue | Adsterra balance $1.21, account-wide (not BP-only) | Adsterra |
| Collector | Every quarter-hour run succeeded in the last 15 listed; snapshot 42/42 crossings | GitHub Actions |
| Production publish | Daily scheduled Vercel publish green Nov 26 to Nov 29 | GitHub Actions |
| Runtime errors (7d) | 0 | Vercel |

Top search pages (28d clicks): home 177 (0.9% CTR on 19.4K impressions),
prescription guide 109 (1.2%), Nogales DeConcini 96, Nogales Mariposa 93,
Progreso-Donna 84, Pharr-Anzalduas 69, Brownsville-Los Indios 69, Otay Mesa 58,
San Ysidro 57, Tornillo 54.

What this says:
- Traffic is real and growing; revenue is effectively zero.
- Search demand lands on Nogales and the Rio Grande Valley, while the only
  live sponsor sits in Juárez. Open slots in Nogales and Nuevo Progreso match
  where readers already are.
- Biggest CTR lever is the homepage snippet (19.4K impressions, 0.9%); PR #215
  covers the prescription guide.
- `ad-slot-diagnostic` is 89% of all Umami events; it drowns decision events in
  the events view.

## Product direction — 2026-09-28

BorderPulse is an independently branded product built by DIGITO. Its own domain,
codebase, operating record and product decisions stay here; DIGITO may describe
the product as proof of its work without folding the crossing experience into
the DIGITO site. DIGITO is an independent creative studio: Make more of technology.

The long-term opportunity is practical, bilingual cross-border decision support
for people who cross for work, family and everyday life. Wait times are the
first useful job, not the whole platform. This direction comes from Sebastian's
cross-border experience; it is a product hypothesis, not a claim of demand.

### Now: earn trust in the free entry point

- [x] Keep a reported CBP lane wait ahead of an empty duplicate row, and store `Lanes Closed` / `N/A` instead of a blank lane. Ysleta 240104/240203 co-occur in the 2026-11-02 feed. Review-only until the collector publishes a new snapshot.
- [~] Review the additive bilingual San Ysidro/Otay crossing console with geographic reports, meaningful motion, observed replay and user-entered detour arithmetic. Draft PR, exact-head QC/CI and a protected preview precede any merge; the existing dashboard and editorial remain.

- [x] Preserve chosen lane through local comparison, crossing detail and sharing
  (PR #152, production `75d80e1`, run `40609553503`). Current waits are labeled by
  lane; aggregate history remains explicitly Standard. Exact-head and live QA pass.
- [~] Clarify full-day historical lowest-hour summaries versus remaining-today
  advice; expose current reports beside the result. Review candidate only, with
  no change to recommendation algorithms or a new forecasting feature.
- [~] Next-hour direction forecast on crossing pages, gated per crossing by a
  4-week out-of-sample backtest (docs/WAIT-FORECAST.md). Review candidate; merge
  publishes. Measure with wait-forecast-view/expand and the weekly gate scores.

- [x] Publish the pair-comparison retrieval guard and Vite 6.4.4 patch (PR #136).
  Production commit `f55167b6`, Actions run `39561576557`, manifest and served
  EN/ES desktop/mobile app were verified October 21. Eight moderate audit
  package entries remain; no usage or conversion increase is established.
- [x] Publish bounded browser-storage, keyboard-navigation and route-metadata
  corrections (PR #137, merge `0ec918a8`). Production run `39649211670`,
  deployment manifest and served EN/ES desktop/mobile behavior were verified
  October 21. Fresh build, 118 unit tests and 402 route navigations passed.
  Broader schema lifecycle, assistive-technology and cross-browser audits
  remain separate work, alongside the eight moderate audit entries.

- [~] QC the October 13 locality-first flow, shareable area URLs and familiar
  crossing names, with a visible inline camera entry on the homepage. Deliver
  useful visible homepage/crossing snapshots without
  JavaScript, preserving timestamps and canonical identity. Validation and
  preview evidence belong to PR #132; not published yet.
- [ ] Reconnect an existing authorized Search Console data path to measure
  query/page impressions, clicks, CTR and area-to-crossing actions after release.
  GSC Wizard reported an ended trial during QC; no subscription was started.

- [~] October 13 competitor feature batch: nine remembered local corridor
  filters, comparisons of the selected eligible lane and click-loaded public
  camera views across El Paso–Juárez, San Diego–Tijuana and Eagle Pass, with
  external official source paths for Nogales, Laredo and Pharr. Prepared on the feature branch;
  production publication is not implied. Keep raw CBP report times visible and
  exclude closed/unverifiable hours, missing reports and stale winner claims.
- [ ] Verify permissible camera sources for Calexico–Mexicali, Brownsville and
  Progreso, and real playback of the prepared viewers. Public source directories
  and road approaches do not establish inspection-queue or live-stream coverage.
- [x] Wait alerts (2026-12-01): open-tab watch live; push and email built and
  hidden until their settings exist. See `docs/WAIT-ALERTS.md`.
- [ ] Switch on push alerts: private Blob store + VAPID/secret env (no spend).
  Before either switch: add alert delivery (best effort, no guarantee) to the
  terms, and Vercel Blob, Resend and the browser push services to the privacy
  page's services and retention sections (`src/lib/legalPages.js`,
  `src/lib/privacyParagraphs.js`, EN and ES).
- [ ] Switch on email alerts: Resend account, DNS records, API key; then add
  bounce/complaint suppression before scaling.
- [ ] Community crossing reports: implement only with a working delivery
  channel and shared storage. See `docs/CROSSING-FEATURES.md`. No report form
  until the service actually accepts and delivers it.

- [x] Correct route hreflangs and bound metadata-navigation checks (PR129/130).
  Production was verified on October 12 at `2b40cb2b`, including reciprocal
  pairs and exact served assets. Those releases are complete; preserve them.
- [x] Preserve document language through metadata cleanup, data/aggregate
  updates and navigation. Content-specific EN/ES routes keep their own language;
  implementation checks and exact publication evidence belong to the scoped PR.
- [x] Keep past walk-or-drive URLs and aliases working when reports disappear.
  The next eligible build restores the comparison. San Luis II is covered.
- [ ] Prioritize stable pedestrian-capability curation for walk-or-drive route
  inventory. Sitemap and prerender currently share a predicate based on lane
  objects in each snapshot, so the inventory fluctuates as reports change.
  Keep this separate from document-language ownership; do not invent capability
  or expand routes without source evidence.
  Issue #59 has a local, source-backed candidate preserving existing Progreso
  International Bridge and Santa Teresa routes across missing reports.
  Review/publication and other-port curation remain open; see the refresh runbook
  for exact input identities, coverage and gates.

- [x] Separate CBP lane report times from snapshot retrieval on dashboard and
  crossing detail cards. Preserve raw report text and unknown dates; release
  verification belongs to the scoped pull request.

- [x] Approved Vercel production cutover: PR #109 merged, Actions publication
  succeeded, and IONOS apex/www DNS plus trusted HTTPS were verified. See
  issue #101 for publication evidence and exact rollback records.
- [x] Historical cutover verification: October 1 and October 2 scheduled
  Vercel production publications succeeded. These do not establish continued
  daily health; October 3-6 publication was blocked by dependency audit findings.
- [x] Implement the October 6 publication dependency repair and bounded
  generated-writer race recovery. Keep all existing release gates and the Pages
  rollback; production recovery requires a successful publication receipt.
- [ ] Verify fresh public history/FX after the repair and observe two subsequent
  scheduled publications. Keep first-week usage/cost review pending separately;
  no second monitoring automation or manual run counts as a scheduled success.
- [x] Publish Router/DOM 7.18.4 within the existing 62 KiB entry gate (PR #141,
  merge/source `5a681bad`, production run `39725320432`, matching READY deployment
  and public manifest). Both CI checks passed; served-version and EN/ES checks
  are recorded in the refresh runbook. Six moderate build-chain entries stay
  separate; parser 6.1.5 is not a Router fix. No security exception or budget change.
- [x] Keep the deferred dashboard summary within snapshot confidence (PR #143,
  source `a14654f3`, production run `39731300070`). Retain dated numbers and
  controls with neutral interpretation on stale/unknown/future/offline input;
  recover immediately on a valid response. Both final CI and native EN/ES QA
  pass; complete unmodified served-byte route suite passes 416 navigations.
- [x] Current-waits views refresh while open and on tab return/reconnection,
  including comparison, crossing, best-time, walk-or-drive and embed routes.
  Slow optional feeds no longer delay waits, and the service worker does not
  silently substitute an old response for the live API.
- [x] Remove the stale shared homepage FAQ schema, preserving visible homepage
  answers and crossing-specific FAQ generation. Bounded release checks cover
  generated metadata and client navigation; release evidence belongs in the PR.
  Broader prerender/runtime schema lifecycle work is outside this correction.
- Keep official northbound CBP data, source timestamps, honest stale states and
  the static fallback reliable. Keep the free experience supported by ads.
- Measure whether people complete a crossing decision and return. Review
  organic landing pages, search clicks, sharing, and actual ad revenue against
  operating cost before claiming an acquisition-to-revenue loop works.
- Improve one end-to-end journey from search query to crossing comparison or
  best-time decision. Avoid thin pages made only to capture more keywords.
- [~] Pilot the San Ysidro-to-Otay Mesa standard-passenger comparison. After
  release, review 30 days of `compare-open` clicks and San Ysidro page visits;
  use Search Console traffic as a guardrail, not causal proof. If Umami reports
  remain inaccessible, verify event emission and defer use claims.
  Comparison sharing and a fixed-choice usefulness prompt are prepared for the
  next release. Read `compare-share` and `compare-feedback` alongside visits;
  a feedback click is stated usefulness, not evidence of a completed crossing.
- [x] Correct the historical-pattern callout using validated weekday/hour
  evidence, sample counts and source dates (PR #139, `98930474`). Production
  run `39718320478`, public manifest and served EN/ES mobile/desktop behavior
  were verified October 22. No live claim is made from historical medians;
  malformed sources get a neutral unavailable state. Audit review is recorded
  in the existing runbook; the eight moderate entries remain separate work.
- Sebastian reports that Stripe is connected for BorderPulse. Verify the
  account, mode, product/Price, webhook and checkout state in Stripe before
  describing any paid offering or accepting a charge. The free, ad-supported
  crossing experience remains the current offer.

- [~] Lane Flip Watch (`/lane-flip/`): reported Ready Lane, SENTRI, and Ready pedestrian versus general, plus a 30-day hour strip. Review candidate only. No production release.

### Next: test one adjacent crossing job

- Interview or observe repeat crossers to find a specific unresolved decision.
  Candidates include departure timing, pedestrian-versus-driving choice,
  port-hour changes and official advisories. The existing trip-planner idea is
  a candidate, not a committed release.
- Prototype one corridor and one job with clear data sources, freshness and
  failure states. Measure use of the decision, not just page views. Only expand
  to more ports after that pilot helps people.
- Any document or program information should link to current official sources
  and state its last review date. Do not imply individualized legal or
  immigration advice.

### Later: a broader platform if use supports it

- Connect proven crossing jobs into a coherent bilingual trip experience.
- Explore business workflow products or sponsorships only with a real buyer,
  a differentiated outcome, a permissible data path and a written commitment.
  Stripe integration work can support a validated offer later; accounts,
  alerts and a database depend on the job being solved.
- Southbound timing needs a reliable, authorized source and an honest
  confidence model before it returns to the live product.

This direction does not override the current reliability and demand gates
below. The next product decision is still evidence about actual use and one
adjacent job, not a paid-stack build.

---

## Next up

Ranked roughly by leverage. Pick what fits the available time.

- [ ] **Read the crossing-hours guide in Search Console** (shipped 2026-12-03, daily build). Compare "hours" and "horario" query impressions, clicks and CTR for Dec 4-31 against Nov 4-Dec 1 (1,350 + 407 impressions, 12 clicks). The guide quotes hours read on December 3; if CBP changes a port's hours, update the guide or render the list from `public/data/crossings.json`.
- [ ] **Read the live-cameras guide in Search Console** (shipped 2026-12-02, daily build). Compare camera-query impressions and clicks for Dec 3-30 against Nov 1-28 (Nogales, Eagle Pass and Bridge 2 camera queries: 953 impressions). The Eagle Pass camera page also links International Bridge I cameras and Piedras Negras traffic cameras; neither is verified or in `src/lib/cameras.js` yet.

### Search snippet follow-ups (added 2026-12-02)
- [x] December 16. Clarified the bilingual SENTRI and southbound guides, added San Ysidro pedestrian comparisons and linked a bilingual weekend report with its source table. Measure clicks on these URLs separately from the December 28 group.
- [x] Shorten the best-time, compare and walk-or-drive detail titles with `fitTitle` (2026-12-11, `src/lib/detailTitles.js`; all 101 prerendered pages now 60 characters or under).
- After the measurement window closes on 2026-12-28: read the 15 frozen pages in Search Console, then apply the same limits to the crossing, cruce and blog templates.
- After 2026-12-28: give crossing and cruce pages the same treatment the best-time pages got on 2026-12-16 (the lightest/heaviest hour by day and the 30-day median in the prerendered HTML). Held so body changes do not blur the title measurement on the 15 frozen bridge pages.
- After 2026-12-28: fix the Spanish crossing meta "cerca de las 1 AM" to "cerca de la 1 AM" (hour 1 takes "la"), and switch the "| Border Pulse" title suffix to "BorderPulse".
- Recheck "san ysidro" (pos 34) and "border wait times" (pos 22) about 4 weeks after the snippet PR merges, to see whether crossing pages took those searches from the homepage.

### Active execution queue — 2026-08-06 audit

The GitHub roadmap issue is [#56](https://github.com/sbc1-code/borderpulse/issues/56).
Work top to bottom; restore product trust before expanding the URL inventory.

- [x] **QC: `/alerts/` was a 404 on direct load** — nav link on every page, never
      prerendered. Fixed, plus `FUNCTIONAL_ROUTES` coverage in smoke-routes so
      sitemap-excluded routes cannot silently regress again. Dead `/status/:id`
      route removed.
- [x] **P0 — pin canonical port identity** — CBP substitutes whole rows for the
      same crossing, moving its URL. Was failing ~22% of deploys and serving a
      hard 404 on `/crossing/paso-del-norte/`. [#73](https://github.com/sbc1-code/borderpulse/pull/73).
- [~] **P0 — restore scheduled data deployment** — implementation shipped
      2026-08-06; keep [#57](https://github.com/sbc1-code/borderpulse/issues/57)
      open until two bot-only cycles publish their exact snapshot commits.
- [x] **P0 — fix the live `/best-time/` hub and add route smoke tests** —
      shipped 2026-08-06. The deploy gate now checks all 175 canonical and 20
      alias routes at desktop and mobile sizes (390 browser navigations).
- [x] **P1 — exclude closed hours from best-time recommendations** — shipped
      2026-08-18 in [#65](https://github.com/sbc1-code/borderpulse/issues/65).
- [x] **P1 — make freshness and missing-data states honest** — [#58](https://github.com/sbc1-code/borderpulse/issues/58) shipped 2026-08-20 in #80. Shared trust model in `src/lib/trustState.js`; thresholds measured, not assumed; headline switched from mean to median (35 → 15 min on a live sample).
- [ ] **P1 — reconcile sitemap aliases and Search Console indexing** — [#59](https://github.com/sbc1-code/borderpulse/issues/59). [#73](https://github.com/sbc1-code/borderpulse/pull/73) removes the root cause (slugs no longer move when CBP renames a port); GSC still needs a reconciliation pass.
- [ ] **P1 — improve CTR on the proven organic landing pages** — [#64](https://github.com/sbc1-code/borderpulse/issues/64).
- [ ] **P1 — instrument the core Umami decision funnel** — [#60](https://github.com/sbc1-code/borderpulse/issues/60).
- [~] **P2 — simplify first-use and mobile crossing selection** — [#62](https://github.com/sbc1-code/borderpulse/issues/62). PRs [#72](https://github.com/sbc1-code/borderpulse/pull/72) (single h1, WCAG 2.2 tap targets) and [#74](https://github.com/sbc1-code/borderpulse/pull/74) (Border Line + mobile card collapse, 17,888px -> 5,269px) cover the accessibility and scroll-length halves. Still open: the first-visit journey itself.
- [x] **P2 — clear vulnerable dependencies and add a CI gate** — [#63](https://github.com/sbc1-code/borderpulse/issues/63). All high severities cleared (8 -> 2 advisories); `scripts/check-audit.mjs` gates `npm test` on new high/critical. The 2 remaining moderates are react-router-only, need a v7 major, and were verified unreachable — accepted by advisory ID. See DECISIONS.md 2026-08-20.

- [x] **Re-bucket the aggregate grid** — shipped 2026-07-27, but NOT as
      weekday/weekend. That plan was measured and rejected: within-Mon-Fri
      spread of day medians is 25 min, 2.5x the Sat-Sun spread of 10 min
      (San Ysidro runs Mon 160 / Tue 160 / Fri 60), so pooling weekdays
      misses the true day median by 25 min at p90 and deletes the page's
      most useful advice. Day-of-week is the signal. Widened along the
      hour axis instead via an adaptive centred window (target 6 samples,
      cap +/-2h). Density median 2 -> 7, 86% of cells clear a floor of 5,
      `MIN_CELL_SAMPLES` raised 2 -> 5. "Last 30 days" copy still holds.
- [x] **Re-verify the best-time blog edits** — shipped 2026-07-27.
      All 14 posts (7 EN + 7 ES) were regenerated against the corrected
      aggregates, and `verify-blog-claims.mjs` now guards 172 figures.
- [ ] **Trip planner v0** — pick crossing + target arrival time → return
      a recommended departure window. Needs design pass first: input
      shape, confidence model, mobile UX. Flagship feature, biggest lift
      on this list.
- [x] **OG cards for `/best-time/:slug`** — shipped 2026-05-09.
      `build-og-cards.mjs` emits 43 per-slug PNGs; prerender wires them
      as og:image / twitter:image.
- [ ] **OG card for `/about`** — same idea, brand-anchored card.
- [x] **Programmatic SEO `/compare/:slugA-vs-:slugB`** — shipped
      2026-05-09. 15 seed pairs prerendered + sitemap'd. Add more
      via the single `COMPARE_PAIRS` inventory in `src/lib/comparePairs.js`.
- [~] **Spanish home entry:** `/es/` is prepared as the indexable Spanish
      homepage, with its own lang, title, description and reciprocal hreflang.
      The in-page toggle still changes shared URLs such as `/`. Not published.
- [ ] **Hreflang for other ES variants:** crossing, best-time and compare
      URLs still share one address and toggle in the browser. Parallel
      routes such as `/mejor-hora/:slug` stay deferred while current
      query evidence is thin.
- [ ] **Refactor: extract `useTypicalDelta` hook** — duplicated in
      `BorderCrossingCard.jsx` and `Embed.jsx`. Pull into `src/lib/`
      once a third caller emerges. Low priority, no user impact.
- [x] **Refactor: extract `usePersistentLanguage` hook** — shipped
      2026-05-09. `src/lib/useLanguage.js` is the single source; six
      inline copies removed.
- [x] **Accessibility deep-dive on older pages** — shipped
      2026-05-09. Dashboard toggle buttons carry `aria-pressed`,
      search has `aria-label`; Blog filter tabs got `aria-pressed`
      + `role="group"`; CrossingDetail and Alerts were already
      labeled. Verified live.
- [x] **Google Search Console sitemap submission** — verified 2026-08-05:
      `/sitemap.xml` is successful, was read that day, and reported 158 URLs
      before this release expanded the sitemap to 175.
- [ ] **Bing Webmaster Tools sitemap submission** — submit `/sitemap.xml`.
      (Not a code task.)
- [x] **Card "best time today" pill** — shipped 2026-05-09. Green
      pill on each homepage card linking to /best-time/<slug>.
      Suppressed when the user is already in the lightest window.

---

## Deferred / blocked on infra

- [ ] **B2B contact CTA** — `hello@borderpulse.com` exists since
      2026-11-30 (used by the clinic request form). Add a lightweight
      business contact path on `/about` or `/methodology`.
- [ ] **Clinic request endpoint** — requests go by `mailto:` today
      (DECISIONS 2026-12-01). Measure demand using received emails.
      A server-side form would require owner approval and review of the
      personal data involved.
- [ ] **Embed analytics** — track which sites embed the widget. Needs
      a server (Cloudflare worker or similar). GitHub Pages doesn't
      expose access logs.
      2026-11-30: the widget iframe now sends an origin-only referrer, so
      Umami pageviews on `/embed/` may already show the host domain. Check
      that in Umami before building anything server-side.
- [ ] **Auth tier (sync, SMS alerts, history)** — only justified if
      consumer paid tier becomes a real direction. See README/strategy
      notes.
- [ ] **Programmatic SEO `/best-time/:slug/:day`** — 7-day variants
      per crossing (≈300 EN + 300 ES = 600 pages). Hold until core
      `/best-time/:slug` ranks; then expand only for the high-traffic
      slugs.
- [x] **WhatsApp-formatted share card with best time included** —
      shipped 2026-05-09. ShareModal lazy-fetches aggregates and
      inlines "(best 7a)" per crossing. NB only.
- [x] **Live-wait share links with WhatsApp/Facebook previews** —
      2026-12-02. `/s/<slug>/<v>` shows the CBP-reported wait in the
      link preview and lands people on the crossing page with UTM tags.
      Next: tag the home ShareModal and city reports the same way.
- [ ] **Migrate CBP fetch off GH Actions cron** — only if cadence
      reliability becomes a competitive issue. Options: Cloudflare
      Workers cron, external cron service. Today the cost (worse UX,
      noisy stale banners) was paid by *removing* the cadence claim
      sitewide rather than improving the cadence itself.

---

## Won't do (for now)

- [-] **Login / account system** — no current need; complicates the
      auth/data-custodian footprint. Revisit only when sync or premium
      features actually exist.
- [-] **Targeted advertising / behavioral tracking** — out of scope.
- [-] **Personal-brand framing on `/about`** — site reads as a project,
      not as a person. Decision logged 2026-04-27.

---

## Shipped (current state)

Snapshot of features live on borderpulse.com today.

### Pages
- `/` — Every crossing grouped by city, west to east, with My crossing
  first for a returning visitor; search, state tabs, area and lane menus;
  the map (`?display=map`) and the detailed card list (`?display=list`)
  on request (2026-12-01 redesign)
- `/crossing/:slug` — Answer card first (wait for the chosen lane, usual-day
  comparison, CBP report clock, every lane as a row), then actions, one ad or
  sponsor card, cameras where the crossing has them, other crossings in the
  city, usual-day chart, 30-day pattern, lane reports, planning links, FAQ, widget
- `/best-time` — Hub table sorted by lightest-hour median across all 44
  crossings
- `/best-time/:slug` — Per-crossing landing page targeting "best time
  to cross [X]" search intent
- `/compare/:pair` — 15 hand-picked same-region crossing comparisons
- `/walk-or-drive/:slug` — 30 pedestrian-vs-vehicle decision pages
- `/blog` + `/blog/:slug` — 36 bilingual posts, 18 EN / 18 ES
- `/alerts` — Notification subscriptions management (toggle / delete
  per row)
- `/about` — Stats, methodology, "what runs in your browser"
- `/embed/:slug` — Iframe-friendly widget with theme/lang/direction
  URL params (intentionally `noindex`)
- `/status/:id` — Stub (existing, not actively used)

### Public data feeds
- `/data/crossings.json` — Live wait times, refreshed by scheduled cron
- `/data/aggregates/{slug}.json` — 30-day rolling per-crossing patterns
- `/data/timelines/index.json` + `/data/timelines/{slug}.json` —
  Curated advisories per crossing (subset)
- `/data/blog/index.json` + `/data/blog/tags.json` — Blog metadata
- `/data/stats.json` — Public aggregate stats (drives `/about`)

### Infra
- Vercel production via `.github/workflows/publish-vercel.yml`; daily prebuilt
  Actions publication plus application changes. IONOS owns domain/DNS.
- GitHub Pages via `.github/workflows/deploy.yml` is manual recovery only.
  Its existing artifact becomes stale; verify a fresh successful build and
  obtain specific DNS approval before using it as production.
- Scheduled CBP refresh via `.github/workflows/fetch-cbp.yml` commits validated
  snapshots and rolling history without deploying Pages. Vercel's latest-data
  fallback reads the committed collector feed independently.
- Sitemap (175 URLs) + RSS (36 entries) regenerated each prebuild
- Desktop/mobile browser smoke gate covers every sitemap URL and generated alias
- Code-split leaf routes (main bundle ~161 KB)
- Robots.txt allows AI crawlers, disallows `/embed/`
- Anonymous page-view analytics via Umami
- Bounded dashboard ad-slot diagnostics through existing Umami: script/DOM/
  container visibility stages only, not billed impressions or revenue. Actual
  ad-network totals still require publisher reports.

## Backlog: sponsored placements (added 2026-11-10)

- Pharmacy sponsor for the medication guides (highest-traffic slot). Not being pitched yet; needs a trusted contact and a vetting pass first.
- City guides as sponsor inventory: Tijuana, Los Algodones, Nuevo Progreso, Nogales. One featured business per category section.
- [x] Self-serve "feature your business" page (2026-11-11, shipped early at Sebastian's call).
- [x] City directory pages, one per sponsor city (Phase 3, 2026-11-11).
- [x] Return-trip guide (Phase 4), EN and ES (#199).
- [x] Markdown tables in guides render as tables (remark-gfm, 2026-11-14).
- Swap the first sponsor's link to its own domain once it has one (currently constandse-dental.vercel.app).
- [x] Advertise page with dated audience figures and a contact email, plus a one-page media kit at /media-kit/ and /kit-de-medios/ (2026-12-04).
- Refresh `src/lib/audience.js` monthly, first around 2026-12-31 (Search Console last 28 days, Umami last 30 days), so the figures never look stale to a buyer.

### Shipped 2026-11-10

- [x] Sponsored card and `src/lib/sponsors.js`, one commercial spot per page (#190).
- [x] First sponsor live on five El Paso/Juárez crossing pages and four guides (#190, #191).
- [x] Juárez dentist crossing guide, EN and ES (#190).
- [x] Sponsor WhatsApp message names BorderPulse (#192).

### Checks due

- 2026-11-16, then weekly: sponsor card clicks, tagged visits and contact taps. Day one of tracking is 2026-11-11; earlier clicks include tests.
- 2026-11-17: Adsterra impressions against the 2026-11-05 to 11-09 baseline (21 impressions, home slot only), `blog-to-waits` top-placement clicks against 7, medication guide bounce against 95%.
- 2 to 4 weeks after 2026-11-10: click rate per crossing page in Search Console against 1.2%.

### Not started

- Sourced line on how often CBP updates its wait times.
- [x] Clearer title for the SENTRI renewal guide (424 impressions, 2 clicks in 28 days) + `<CrossingWaitLinks />` on SENTRI and Los Algodones EN/ES guides (shipped 2026-11-25).
- [x] Spanish crossing pages (`/cruce/:slug/`, 42 prerendered pages with Spanish titles, FAQs, snapshots, sitemap entries, and reciprocal hreflang links, shipped 2026-11-25).

## Google Maps API, Crossing Atlas & Monetization (added 2026-11-25)

Reference plan: `docs/ATLAS-AND-GOOGLE-MAPS-PLAN.md`

- [x] Stage two-country Crossing Atlas pilot in `drafts/atlas-pilot/` with BorderPulse visual design tokens, mobile glance strip, bounded rollover logic, and replay tests (2026-11-25).
- [ ] **Manual GCP Console setup (Sebastian):** Configure billing budget alerts ($5/$8/$9.50/$10), strict per-API daily/minute request quotas capping monthly Google Maps Platform spend at <= $10/mo, and HTTP-referrer + API-restricted keys.
- [x] **Crossing Atlas production integration:** Native accessible `/atlas/` and `/es/atlas/` React routes live in main navigation (`src/pages/Atlas.jsx`) combining live US–Mexico CBP lane waits, saved favorites sync, city directory links, two-direction Canada–US pilot, and opt-in `$10/mo`-capped Google Maps support with zero-cost globe fallback (shipped 2026-11-25).
- [ ] **Own #1 on Laredo bridge cameras (branch 2026-12-03):** city stills on the four Laredo pages, search names for 16 more bridges. Measure 28 days after merge against the Dec 3 baseline in the PR.
- [ ] **Content & SEO growth:** Continue upgrading high-impression bilingual guides with search-intent titles and `<CrossingWaitLinks />`, plus corridor/city guides targeting medical and commuter traffic.
- [ ] **Monetization progression (Adsterra -> AdSense):** Keep Adsterra + direct sponsors active (1 commercial spot per page), track Search Console CTR and Umami slot visibility, and transition high-intent guides to Google AdSense once traffic and policy readiness justify higher-RPM placements.

## Destination guides (added 2026-11-30)

- Shipped on branch: El Paso / Juárez pilot, both sides, EN/ES. Template in `docs/DESTINATION-GUIDES.md`.
- Next cities, by crossing-page search impressions (Search Console, Nov 1-28, 2026): Nogales (Mariposa 4,406 + DeConcini 4,013), Rio Grande Valley (Progreso/Donna 4,034, Hidalgo 2,452), Eagle Pass (4,193 + 1,703), then Tijuana / San Diego. Destination keyword volume not yet measured.
- Nogales, Rio Grande Valley and Eagle Pass / Piedras Negras drafted 2026-11-30 (stacked on the El Paso PR). Next: Tijuana / San Diego, then Del Rio / Acuña and Laredo.
- San Diego / Tijuana, Calexico / Mexicali and Yuma shipped on branch 2026-12-01 (ranked by Search Console impressions and BTS 2025 crossings). Laredo (US only), Del Rio / Acuña and Lukeville / Sonoyta shipped on branch the same day. Douglas / Agua Prieta, Presidio (US only) and Columbus (US only) shipped on branch the same day. Rio Grande City and Roma (US only) share one guide, shipped on branch the same day, with drive times from both bridges. Every passenger port now links a guide.
- Open: a monthly re-check of each Mexico guide's advisory date; measured search demand for destination terms.

## City wait reports (added 2026-11-30)

- [x] City pages lead with the live CBP report by lane; six report-only cities added (Mexicali, San Luis Río Colorado, Piedras Negras, Nuevo Laredo, Reynosa, Matamoros). See CHANGELOG 2026-11-30.
- [ ] Measure the 22 city pages in Search Console 28 days after release (clicks, impressions, position for "garitas/puentes <city> hoy" and "<city> border wait times"). Baseline: the five existing city pages had no wait numbers and are not in the Nov 30 top pages.
- [ ] Open listings in a report-only city only after its checkout links exist and Search Console shows readers there (Reynosa and Matamoros crossings already rank).
- [ ] Southbound waits on city pages where the southbound feed covers the city.

## Answer-first redesign (added 2026-12-01)

Brief, audit and baseline: project doc `redesign-brief-audit-2026-11-30`. Shipped work: CHANGELOG 2026-12-01. Decisions: DECISIONS 2026-12-01.

- [x] Shell (phone tab bar, desktop top bar, footer with city reports), answer-first crossing page, by-city home, My crossing, install card, WhatsApp share with the numbers, older-report label, one status scale, per-page download budgets.
- [ ] Read the result on 2026-12-29: 28 days of Umami (`my-crossing-save`, `my-crossing-open`, `install-prompt-*`, `app-installed`, `crossing-share`, `embed-copy`, `guide-open`, pageviews per visit) against the baseline in the project doc (3,360 visitors and 6,160 views in the 30 days to Nov 30), and the Search Console window for the 15 bridge pages and the prescription guide that closes 2026-12-28. Titles, descriptions and h1 on those pages stay frozen until then; `scripts/test-frozen-search-snippets.mjs` turns itself off after that date and should be deleted or re-pinned.
- [ ] Second pass, own PR: city report as one table (lanes down, crossings across), guides index grouped by topic (it is one list of 102 posts, about 25,000 px on a phone), current waits for a medical guide's bridges at its top, and the Spanish leftovers the audit lists ("1 abiertas" on city reports, "esperas en vivo" in the Atlas description).
- [ ] Back to a long guide loses the reader's place on a phone: leaving the Rio Grande City guide from 11,800 px down and pressing Back returned to about 2,900 px (measured 2026-12-01 at 390 px, plain link and section link alike). The guide body loads on demand, so the page is still short when the browser restores the position. Needs a saved position per history entry, restored after the body is drawn.
- [x] Wait alerts (PR #238) mounts its signup card inside `#wait-alerts` on the crossing page: under the actions, above the ad. The exact element is in the comment there.
- [ ] Second ad position (end of the crossing page and of home) needs its own Adsterra placement in `src/lib/adSlots.js`, or the Google switch. Empty until then.
- [ ] When AdSense is approved: `GOOGLE_ADS_ENABLED` covers home only by design (`googleAdsAllowed`, `scripts/check-google-ads.mjs`). Extending it to crossing pages is a deliberate change to that list and its check, not a flag flip.
- [ ] Pedestrian Ready is shown on the answer card but cannot be chosen as the lane: `LOCAL_LANES` has four keys and every lane-aware link validates against it. Adding a fifth touches Best time, Compare, share text and the lane checks.
- [ ] Fort Hancock is on Mountain time (CBP prints `MST` on its reports, port `l24501`) but `getPortTimezone` returns Central for it: it is missing from `MOUNTAIN_TZ_PORTS` in `src/components/utils/crossingMeta.js`. Predates this work. The older-report label is not affected (both clock readings must agree); the usual-day comparison and Best time for that port are an hour off. Fix in its own change and rebuild the aggregates.
- [ ] No `/cities` hub: the Cities tab opens the saved crossing's city report, or Tijuana. A hub page would be a new URL and needs its own title and description.
- [ ] Layout shift on pages this pass did not rework, measured under phone throttling (main in brackets): best time for one crossing 0.41 (0.50), best time index 0.29 (0.27), lane flips 0.18 (0.11), about 0.16 (0.15). Same cause on each: the page draws before its data and then grows. The fix used on the city report (draw once the data has answered) applies.
- [ ] First paint on crossing pages is 0.2 s later than main (2.3 to 2.5 s in Lighthouse) because the route's files are preloaded alongside the stylesheet. Try a lower fetch priority on the route preloads.
