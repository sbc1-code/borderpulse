# DECISIONS

## 2026-12-28 · Footer and legal pages say what a lawsuit would test

Owner, 2026-12-28: "Basically i want all the legal and footer shit on point", after "Just make sure we dont get sued". The footer now names the site as independent of CBP and any government agency on every page (impersonation of a government source is the clearest risk for a border-wait site). The privacy notice's health section covers page visits, not only old clinic requests, because Washington's My Health My Data Act lets people sue over health data collected through ad tracking. Sponsor terms bar result or cure claims and pharmacy cards that offer shipping to the U.S. or prescription medicine without a prescription, since the site could be named alongside a sponsor for its ad.

## 2026-12-28 · Every main page gets one Google spot, beside at most one sponsor card

Owner, 2026-12-28, after turning on Auto ads in AdSense: "ads in place of a sponsor. If a sponsor buys a slot, they buy the slot. Or both, honestly ... people can handle it. But just one ad slot and one sponsor slot, so like we also don't just like spam." Asked about Auto ads placing ads at the top: "Its fine honestly". So home, crossing pages, guides, the guide list, best-time and city pages each carry one manual Google spot. On a crossing page it takes the card spot when there is no sponsor and moves to the end of the page when there is one. Medical guides included. Auto ads can add Google-placed ads on top of that; the owner accepted it. Disclosures say Google picks the ads and can place some at the top. Replaces the "no ad beside a card" and "never at the top" parts of the earlier 2026-12-28 Google ads decision. Sponsor terms now also say there is no promised result and that the sponsor owns its licenses and claims (owner: "Just make sure we dont get sued").

## 2026-12-28 · Self-serve listings come back, nothing else that needs a person

Owner, 2026-12-28: "it's a mortgage, or like even after taxes. So how do you make it happen? I don't want your ifs and buts", while keeping it something he does not count on or stress over. So the Dec 26 sales retirement is reversed for self-serve listings only: the Feature your business page, the media kit, the open-spot buttons on city pages and the one-sale Stripe link per city and category come back as they were on Dec 25. Still retired: sponsor outreach, sales calls and the clinic request form (2026-12-26, run unattended). One business per category per city, never two rivals on one page. Google ads stay as set on 2026-12-28. Replaces the selling part of 2026-12-26.

## 2026-12-22 · Cities in the menu is a list, not one city

Owner, 2026-12-22: "it only shows Tijuana." The Cities button used to jump to the saved crossing's city, or Tijuana. A menu label in the plural opens the full list; the saved crossing already has its own tab.

## 2026-12-22 · One link list for the app and the first HTML

Search Console (Dec 17) had 211 pages discovered but never crawled, and the first HTML of most pages linked almost nothing. Crossing, city and guide pages now take their links from `src/lib/planLinks.js`, `crossingGuides.js` and `relatedGuides.js` in both the app and the prerenderer, so what a crawler gets is what a reader sees. Add a guide's link there, not in one of the two. McAllen's camera viewer needs a shared login the city posts on its page; we link the page and do not repeat the login.

## 2026-12-22 · Guides credit BorderPulse, not a person

Owner, 2026-12-22, for privacy: no personal name or hometown on the site. Reviewed guides keep the "reviewed before publishing" disclosure; the byline and BlogPosting author are BorderPulse.

## 2026-12-28 · Google ads on, set and forget

Owner, 2026-12-28, after Google approved the site: "Set up the ad slots", "but still keep it not something that eats my time or is expected to be a biz". So Google AdSense runs with no upkeep: manual units only (Auto ads stays off in the AdSense account, because it can place ads at the top), one ad per page at most, never at the top and never on a page with a local business card. Spots: bottom of home, the card spot on crossing pages, after the next-step box on non-medical guides. Medical guides stay ad-free so Google cannot put a rival clinic or a health ad beside the advice. No revenue reporting, routine or monitoring is added. Partially amends 2026-12-17 (no network refill) for Google only.

## 2026-12-26 · The site has to run unattended

Owner decision: no recurring work on BorderPulse. Anything that promises or needs a person is automated or removed, so the clinic request form is gone. The daily publication no longer stops on a new dependency advisory, because it rebuilds dependencies that are already live and stopping only makes the data stale (this happened Oct 3 to 6). The data gates still stop a bad publication. Still needs a person: renewing the scheduler key by 2027-12-20 (without it the GitHub cron keeps refreshing, less punctually) and keeping the domain paid.

## 2026-12-26 · BorderPulse is a community project, not a business

Owner decision: stop running BorderPulse as a business and leave it as a community build. The site stays up, free, with as little upkeep as possible. Selling stops: no sales pages, prices, checkout links, media kit or sponsor outreach. This replaces the sponsorship-sales decisions of 2026-11-11, 2026-12-04, 2026-12-17 and 2026-12-22. Existing local business cards are unpaid and stay labeled Sponsored, because a card is still a placement and not a recommendation. Retired URLs redirect in their own language rather than returning 404. "Community" describes who it is for; the license and outside contributions are unchanged. Google ads stay an option (owner, 2026-12-26: only if they need no extra work). The code, `ads.txt` and privacy wording remain, switched off. One spot is wired at the bottom of the home page; limits are no ad at the top of a page, two spots at most and no adult ads. Copy must not promise an ad-free site.

## 2026-12-22 · Sponsor figures count phones only; the sitemap lists pages worth crawling

Owner, 2026-12-22: ship the search fixes and correct the visitor number. Umami's all-device total includes visits that look automated, so audience figures use device = mobile until that traffic is filtered at the source. The sitemap leaves out per-crossing Lane Flip pages and dated notices (`scripts/lib/dated-notices.mjs`) while Google leaves much of the site uncrawled. Nothing is removed or set to noindex.

## 2026-12-16 · The Dec 28 search-snippet hold is lifted early

Owner, 2026-12-16: "why would I wait until December 28th? Let's just keep it rolling." Title, description and body changes on the 15 bridge pages and the prescription guides ship now instead of after the measurement window. The Search Console read of the Nov 30 title change will be blended with these changes; read it as one combined before/after.

## 2026-12-17 · Direct sponsorships only

The owner retired Adsterra after repeated possible automatic exits. A warning could include a blocked attempt and did not establish the responsible script. Do not refill unsold spots with another network. Keep listings labeled, below the answer and independent of the wait data. This supersedes previous network advertising plans.

## 2026-12-16 · Separate redirect alert retention from notification grouping

Scheduled GitHub runs were four to six hours apart while the signal expired after 55 minutes. Also trigger on completion of the existing externally scheduled collector, without adding work to the data writer or giving it access to warning data. Retain only the latest timestamp in Runtime Cache for up to a day. This groups repeated attempts and tolerates delays. It cannot recover evicted signals or guarantee browser and email delivery. Verify the monitor via a manual run and inspect the next workflow_run on main.

## 2026-12-16 · Prevent automatic exits separately from alert delivery

A network script can leave callbacks behind after the ad disappears. Install the navigation guard before loading the script and keep it for the document lifetime. Skip network ads if the browser lacks the required navigation signals. Reporting is best effort and must never be required for cancellation. Warning #296 did not identify a campaign. Keep the network pause switch available for incidents the guard cannot prevent.

## 2026-12-16 · Keep links stable during the December search measurement

The prescription guides show the SENTRI guides in related links. Use separate related card text for those two destinations to keep the referring pages unchanged during the test. Check generated HTML with identical CBP data, plus related cards rendered by the app. Keep the new weekend report separate from the rolling comparison. Its sample covers only 18 matched hours.

## 2026-12-16 · Preserve historical comparison links across data changes

All 42 crossing IDs had an eligible walk-or-drive route in at least one of 94 production builds reviewed on December 16. San Luis II disappeared on the next data refresh after the seven-link fix. Use the crossing catalog and its aliases for link recovery on every build, with no second port list. Only eligible comparisons belong in the sitemap. An old URL does not establish pedestrian service.

## 2026-12-16 · Cameras take the main-menu spot of Lane flips and Atlas

Owner, 2026-12-16: go ahead with the review's fixes. Menu space goes to what people search for: camera queries show measured demand, Lane flips and Atlas drew about 25 to 28 views a month. Both pages stay one tap away in the phone menu and in the footer; nothing is removed.

## 2026-12-16 · The legal pages and footer name DIGITO as operator, as plain text

Owner, 2026-12-15 and 2026-12-16: BorderPulse is a DIGITO product and the DIGITO mailing address (5708 Hollister Ave Suite A PMB 1042, Goleta, CA 93117, an iPostal1 box) is used wherever a business address is needed; "Yes" to the review's legal fixes. A privacy notice has to say who controls the data and where to reach them, so the privacy notice, terms, disclosures, accessibility page and footer name DIGITO and that address. This narrows the 2026-08-16 rule rather than reversing it: no DIGITO logo, catalog or link to digito.technology, only the operator line. No entity type (LLC or other) is stated until the owner confirms one.

## 2026-12-07 · The name is BorderPulse, one word

Owner, 2026-12-07 (by voice): the name is one word, together; "Always has been." Site text, legal pages, guides and structured data use "BorderPulse"; structured data keeps "Border Pulse" as alternateName. Crossing and guide `<title>` suffixes switch after the 2026-12-28 measurement window, not before.

## 2026-12-04 · Sponsor figures live in one dated file; the media kit is a static page

Owner, 2026-12-04: Border Pulse should be "presentable to clients" this weekend. A buyer decides on numbers, so the advertise page and the media kit show only figures copied from Search Console and Umami, each with its date range, site-wide and labeled as such; city figures are given on request, not estimated. Both read `src/lib/audience.js`, so they cannot disagree, and a refresh changes every number and date in one commit. The media kit is static HTML from prerender rather than an app route: it has to open fast from a link in an email or WhatsApp, print to one sheet, and add nothing to any route's bundle. It is noindex because its figures date; the advertise page is the one meant for search.

## 2026-12-03 · Laredo stills load on the page; search names grow beyond the frozen 15

Owner, 2026-12-03: "Owning #1 spots". Laredo camera searches outnumber Laredo wait searches about ten to one on our pages, so the bridge pages show the City of Laredo's published stills directly instead of a link out. The city's own page says third parties link to these image files directly. Only the city's files are used, with attribution and a link to its page; no proxy, no copies. New search names apply only to bridges outside the Dec 1 to 28 measurement set.

## 2026-12-02 · A one-time Claude API build, as an owner-approved exception to "no LLM API spend"

Owner, 2026-12-02, on using his remaining Claude API credits: "This or something like it but noting it will only run intil dec 10th so more of a one time mega build with it." The 2026-10-29 rule (no LLM runtime credential or API spend) stays the default; this is one manual job that refuses to call the API after 2026-12-10 and needs the owner's own `ANTHROPIC_API_KEY` secret. It writes data articles, not keyword variants: each topic is a crossing area with real 30-day CBP history and no best-time article yet, and the 2026-08-06 rule against mass programmatic pages still holds. Trust comes from the method, not the model: figures come only from a published fact sheet and a script rejects anything else, closed hours are excluded, the AI byline and disclosure follow the 2026-10-29 rule, and everything lands as a PR for the owner. See `docs/MEGA-BUILD.md`.

## 2026-12-02 · Cameras sit right after the commercial spot; a paying sponsor can bring its own look

Owner, 2026-12-02: cameras "where available they should stay", and Dr. Constandse's card "should be distinctive to his branding to stand out clearly". Cameras are part of the answer for the crossings that have them, so they come before the other crossings and the charts. They stay after the one commercial spot so the ad rule (answer first, then one ad) holds. A sponsor's look is data (`brand` in `src/lib/sponsors.js`: colors, a self-hosted font, a photo and a headline from the sponsor's own site), never code per sponsor, and it never changes the label, the disclosure or what is tracked.

## 2026-12-02 · Shared links go through /s/ so the preview shows the current wait

Crossing pages are static HTML rebuilt once a day, so their own preview image cannot carry a live number, and WhatsApp and Facebook cache previews per URL. Shares therefore point at `/s/<slug>/<15-minute bucket>`: link-preview bots (matched by user agent) get a small noindex page with the current wait in its title and image, and everyone else, search crawlers included, gets a 302 to the canonical crossing page with UTM tags. `og:url` is the share link itself, because Facebook re-reads the `og:url` page and the canonical page only has the daily card. A misidentified person on the preview page is sent on by script. The image renderer reuses the build's resvg rather than adding `@vercel/og`; any render or data failure redirects to the static card so a preview is never blank.

## 2026-12-01 · An alert has to mean the site needs attention

Owner's rule, given 2026-12-01: no false alarms and no noise. A red run or an `[ops]` issue is only for a problem with the site, its data or a publish. Bookkeeping around the alert (finding, opening, commenting on or closing the issue) retries and never decides a run's result. Before adding a check, ask what its failure would tell the owner to do; if the answer is nothing, it is a log line, not an alert.

## 2026-12-01 · A section link holds its section until the page settles

Routes load on demand, so a `#section` link cannot jump once and be done: the section appears late and content above it can still arrive. `ScrollToTop` re-places the section on each page change for up to 8 seconds, stops after 0.9 seconds of stillness, and stops at once on the reader's first input so it never fights a scroll. `#find` on home is excluded because that page moves focus to the search field itself.

## 2026-12-01 · Open judgment calls go to the visitor first; ads are the stated exception

Owner's standing rule, given 2026-12-01: when a choice is open, pick what is best for the person using the page and for the interface, and do not stop to ask. Ads are the exception: they stay where the brief put them (value first, one right after the answer) and have to earn that space. First use: the wait-alerts card is one line until tapped. Open, it stood about 370 px tall on a 390 px phone and pushed the ad from about 820 px to about 1,190; collapsed, the ad sits at about 890. It opens by itself while a watch is running, has fired or is half set up.

## 2026-12-01 · Wait alerts: open-tab first, push and email only when they can deliver

Wait alerts ship in three ways behind one card. The open-tab watch needs nothing and is live on merge; it is labeled as a watch while the page is open, never as an alert. Push and email are built but the card shows them only when `/api/alerts?action=config` reports their settings exist, so no form collects an address before delivery works. Storage is a private Vercel Blob store (one file per alert, path encodes port, lane and level so one list per collector run finds matches) rather than a database, because it is on the existing Vercel account with no new vendor; the collector calls the function with a GitHub OIDC token instead of a shared secret. Web push is implemented with `node:crypto` rather than the `web-push` package to keep dependencies to one (`@vercel/blob`). Email uses Resend because its free tier covers the pilot and it needs only an API key and DNS records; a daily cap below the free limit makes it fail closed instead of incurring charges. All 42 crossings are eligible rather than one pilot corridor: the evaluator runs once per collector run whatever the number of crossings, so a single corridor saves nothing; volume is bounded by the caps instead. A drop counts only between two readings at most 45 minutes apart. Bounce and complaint suppression is still to build before email scales.

## 2026-12-01 · Legal pages describe what runs today, and the ad opt-out is a real switch

Terms, disclosures, accessibility and the privacy additions state current behavior only, with no compliance or conformance claims. California law may treat loading the Adsterra script as a "sale" or "sharing" of personal information, so the privacy page offers a Do not sell or share switch and honors Global Privacy Control; both keep the ad scripts off for that browser, and sponsor cards (no ad script) still show. This replaces the earlier line that the site had no ad opt-out. Defaults the owner must confirm: governing law California, the business named "Border Pulse" with no legal entity, sponsor cancellation by email (renewal stops, the paid month runs out), liability capped at the greater of 12 months of payments or $100, and guides bylined to a person described as AI-assisted and reviewed before publishing. Paid-plan refund terms and alert consent text are drafted but not rendered until those features exist. A lawyer should review all of it before the site scales or takes paid visitors.

## 2026-12-01 · The answer leads every wait page, on one status scale

A crossing page opens on one card: the wait for the lane being viewed, how it compares with a usual day at this hour, CBP's report clock, when Border Pulse last checked, and the source. Every other lane is a tappable row inside that card, so the lane menu is gone from crossing pages; the lane is still URL context (`?lane=`, 2026-10-27 and 2026-11-07 rules unchanged). Everything else on the page follows the answer in a fixed order: actions, the alerts mount, the one ad or sponsor card, other crossings in the same city, usual-day chart, cameras, 30-day pattern, lane reports, planning links, FAQ, widget. One scale colors every wait and chart: Light under 15 minutes, Moderate 15 to 44, Heavy 45 or more (Corta, Moderada, Larga). The hourly charts used 30 and 60, which let the same number read green on a chart and amber on a card. Titles, meta descriptions and h1 text are untouched, and `scripts/test-frozen-search-snippets.mjs` pins the 15 bridge pages and the prescription guide until the Search Console read on 2026-12-28.

## 2026-12-01 · Home opens by city; the map and the detailed list load on request

Home lists every crossing grouped by city, west to east, each city linking to its report. The 2026-10-30 map stays as built, one tap away (`?display=map`); the detailed card list is `?display=list`. Links that carry `port` or `mode` without `display` still open the map and are normalized to `display=map`, and `/corridor/:id` redirects there, so existing map links keep working. Why: the map view put the first wait about 650 px down a phone behind 14 controls and downloaded the map on every visit, and nothing above the footer led to city reports, guides or medical pages. The three home filters of 2026-11-10 stay: state tabs, the area menu and search. The area and lane menus sit behind "Change" in the by-city view because the list already shows every city.

## 2026-12-01 · My crossing is the first saved crossing, kept in the browser

Saving a crossing is the return-visit feature: the first saved crossing becomes "My crossing", home opens on it as the answer card, and the phone tab bar and the desktop top bar link to it from every page. It reuses the existing `borderPulse_favorites` list (first entry wins) plus a small cached record for the shell (`borderPulse_myCrossing`) and the lane last chosen (`borderPulse_lane`). The remembered lane only decorates My crossing links and the home card; a URL without `?lane=` is never rewritten, so Back and shared links mean what they say. The install card appears after a save, not on arrival, and gives the Share, Add to Home Screen steps on iPhone because Safari has no install prompt. No account, no server.

## 2026-12-01 · A CBP report whose clock cannot be recent is labeled an older report

Narrows 2026-10-12 ("retrieval time cannot establish a lane report's age"). CBP's `update_time` is a clock with no date, so its real age stays unknown and its text is still shown verbatim. What can be shown is a minimum: when the clock reads at least 3 hours behind the port's local time, the report is at least that old. Those reports are labeled "Older report", drawn in grey instead of a status color, left out of the usual-day comparison, and carry the minimum ("at least 21 h ago"). Two guards keep the label honest: a clock up to 90 minutes ahead of local time is treated as the same hour (Bridge of the Americas read 9:00 pm at 8:38 pm local on 2026-11-30), and both readings of the clock, the port's own zone and the zone CBP printed, must agree it is old (Douglas and Naco print PST on Arizona time). Border Pulse still never states which day a report is from.

## 2026-12-01 · The network ad is not requested in EU, EEA, UK or Swiss time zones

No consent tool runs on the site and the brief rules out new ad scripts, so where consent would be required the Adsterra script is simply not loaded: `src/lib/adRegion.js` checks the browser's time zone. It is a coarse proxy (a traveler's phone keeps its home zone), it is not legal sign-off, and it costs nothing today: the audience is the US-Mexico border. Sponsor cards and first-party cookieless analytics are unaffected. The privacy page describes the behavior as it runs. Revisit with a real consent tool if European traffic ever matters, or when the Google switch is turned on (its own consent path is already prepared, 2026-11-25).

## 2026-12-01 · One ad right after the answer; a second position waits for its own placement

The one commercial spot per page (2026-11-10) moves up: on a crossing page it follows the answer and the action buttons (819 px down a 390 px phone on San Ysidro, was 2,752), on home it follows My crossing or the first state. A sponsor card takes the same position and replaces the network ad, so the sales-page promise holds: never a sponsor and an ad together. The owner's rule allows a second spot at the bottom. The one Adsterra placement can render once per page, so that position is wired and empty (`src/lib/adSlots.js`, guarded by a unit test) until it gets a placement of its own. This also changes 2026-11-11 for one case: a sponsor city with no live sponsor (today every sponsor city except Ciudad Juárez) shows the network ad below its report and its open spots as one compact block, instead of six empty boxes and no ad. A city with any live sponsor still carries no network ad.

## 2026-12-01 · The download budget is per page, not per entry file

`scripts/check-bundle-size.mjs` now measures what a page downloads before it can run: the entry, everything the entry imports, and the route's own chunk with its imports, per route, plus the largest single guide body. The old gate measured the entry file alone and read 62.60 of 62.7 KB while every page downloaded 238 KB, because a shared vendor chunk carried the chart library and the whole UI kit. Splitting rules that follow from it: no hand-made vendor chunk beyond React and the router, home is a lazy route like every other, each guide is its own chunk (guides used to ship all 102 together), and each prerendered page preloads its route's files. Tailwind no longer scans the 40 unused files in `src/components/ui/`.

## 2026-12-01 · Each page scopes the browser's saved scroll path with its own id

Chrome reopens a reloaded page at whatever was on screen, found again through a saved CSS path, and on Back it resolves that path while the page being left is still mounted. With utility classes a path such as `#main-content>.mx-auto>.items-center` matched an unrelated element on the other page, and a reloaded crossing page came back about 1,000 px down. `Layout` wraps each page in a box-less element with a per-page id, so a saved path can only match its own page. Do not remove the wrapper; `scripts/check-router-navigation.mjs` covers it.

## 2026-12-01 · A Mexico-side guide needs official pages for its places, or it is not published

Where no official Mexican tourism, municipal or federal page describes places in a border town (Los Algodones; later Ojinaga and Puerto Palomas, whose US-side guides say why), the corridor gets a US-side guide only, and the crossing pages link that. A thin page made of advisory text and "not verified" lines does not help a reader and duplicates existing posts. Precautions in every Mexico guide separate the advisory's own country-wide rules (no travel between cities after dark, dispatched taxis or apps, not alone, not border-to-interior by road, comply at checkpoints) from Border Pulse's suggestions. Drive times may start a few blocks from the port when starting at the port itself makes the map route through Mexico; the guide names the starting point.

## 2026-12-01 · A gated next-hour direction call replaces the blanket no-forecast rule

Crossing pages may show whether the standard car line is likely to get longer or may ease in the next hour. This reverses the no-forecast stance of 2026-10-27 for this one card only; historical lightest-hour lines everywhere else stay labeled "not a forecast". It is a direction, never minutes: on the archive, no minute estimate beat "the wait stays as reported". A crossing shows a direction only when its last 4 weeks of out-of-sample calls in that direction were right at least 60% of the time over 20+ calls; failing directions are never published. Shown only with a fresh snapshot (45 minutes or less) and the standard lane selected, directly under the live CBP answer, labeled as an estimate from stored reports and not a promise. Built in the data job from `data/archive/`, not per visitor. Method and numbers: docs/WAIT-FORECAST.md.

## 2026-12-01 · Clinic requests go by the visitor's own email app first

The Juárez medical guides carry a request form after the guide's opening answer. Submitting opens the visitor's email app with a prefilled message to `hello@borderpulse.com` (`mailto:`), which exists and forwards to the owner's mail since 2026-11-30, so the "no fake contact paths" rule is met for this path. Mailto keeps the site free of any server that stores personal data and adds no service, key or cost. The trade-off is a drop between "email composed" and "email sent", which the `clinic-request-submit` event cannot see; real leads are what reaches the inbox. A form endpoint (a Vercel function with an email API, or a hosted form service) needs the owner's yes because it adds a service and holds personal data server-side; `buildRequestEmail()` already formats the payload it would post. Fields stay minimal (name, reply method, treatment type, rough timing, optional note), the form asks for consent to pass the request to a clinic, and analytics receive enum values only. Requests are passed on by hand, never automatically.

## 2026-11-30 · No Mexico-side guide in Level 4 states; the stricter advisory reading wins

Tamaulipas is Level 4 ("Do not travel"), so the Rio Grande Valley gets a US-side guide only, with a section saying why; Reynosa and Nuevo Progreso get no destination guide. The Coahuila section reads "Reconsider travel" (Level 3 wording) while the page groups the state with Level 2; the Piedras Negras guide records level 3 and says so. Places outside the advisory's permitted areas for U.S. government employees (Magdalena de Kino in Sonora, Guerrero in Coahuila) may appear, clearly labeled as outside them, as Border Pulse's reading of the text. Corridors without a sponsor city (Eagle Pass, Hidalgo/Pharr) link their guides from crossing pages through `TRIP_GUIDE_CORRIDORS`, without creating city pages.

## 2026-11-30 · Destination guides lead with the travel advisory and never call a place safe

Destination guides cover places within about two hours of a crossing, one guide per side. A guide with any place in Mexico opens with the current U.S. State Department advisory for that state (level, date issued, date checked, link) before its first section, advises daytime travel and the advisory's own precautions, and says plainly where a place falls outside what the advisory allows. Border Pulse never rates a place as safe or unsafe. The schema and tests block a Mexico guide without the advisory. Facts come from official pages or are marked unverified; drive times are measured and dated.

## 2026-11-30 · City reports show the historical lightest hour, not a forecast

The best-time line on a city report reuses the 2026-10-27 rule: a historical lowest median for the full local weekday, labeled as historical, "may have passed" and not a forecast. It does not pick the next upcoming hour or predict today's line, which would reverse the no-forecast decision. The weekday is the city's own clock, and the window is the same 30-day aggregate the crossing cards use, so the two pages cannot disagree.

## 2026-11-30 · City pages answer first; report cities are separate from sponsor cities

A city page leads with the CBP wait report for that city's crossings, then the business listings. `REPORT_CITIES` (`src/lib/cityReports.js`) is the list of cities with a report; `CITIES` (`src/lib/sponsors.js`) stays the list with listings to sell. A city joins `CITIES` only when its checkout links exist, so a report-only city never shows a sold-out or reserved spot. One commercial spot per page still holds: listings on sponsor cities, one network ad below the report elsewhere. Single-crossing towns get no city page; their crossing page already answers the same question and a second page would duplicate it. The page title says "hoy" / "today" with no date, and the dated line is the snapshot fetch time, so the page cannot claim a day its data is not from. The shortest-wait label compares reported standard car waits only and is not a forecast or a trip-time comparison.

## 2026-11-30 · Keep every collected wait report, as daily CSVs in the repo

The collector's Git history already held every snapshot, but only 30 days were readable. `data/archive/` materializes all of it as one CSV per UTC day, rows only on change, outside `public/` so it never ships in the bundle. It stays in this public repo instead of a paid store: about 6 MB per year compressed, no new service. Completed days are immutable; the archive describes stored, normalized fetches, not raw CBP bodies. Building on it (longer best-time windows, any forecast) is a separate decision.

## 2026-11-30 · Crossing titles and headings use the search name, not the CBP name

For crossings listed in `SEARCH_NAMES` (`src/lib/crossingSeo.js`), the title, meta description and h1 use the name people search plus the Mexican twin city in parentheses. CBP names (`Calexico - West`, `San Luis - San Luis I`) stay the official identity in tables, FAQ, schema and slugs. Twin cities are added only where the pairing is plain geography; no wait or hours claim is added beyond CBP's own data. Unlisted crossings keep the display name.

## 2026-11-25 · Google Maps API reactivation capped at $10/month; Crossing Atlas pilot staged; Adsterra -> AdSense path documented

- Reactivating Google Maps Platform under Google Cloud Services is gated behind a strict **$10.00/month** spend ceiling enforced primarily via **GCP per-API daily/minute request quotas** (since billing budgets alert rather than stop usage), paired with HTTP referrer/API key restrictions, $10 budget alerts, and lazy-loaded client integration.
- Core wait times and the **Crossing Atlas** (`drafts/atlas-pilot/`) must remain 100% functional without paid APIs, degrading gracefully to the zero-cost vector/canvas globe if quota is reached or keys are absent.
- Monetization stays on **Adsterra + direct city/corridor sponsors** (preserving the 1-commercial-spot-per-page invariant) while bilingual content depth, Search Console CTR optimizations, and Atlas engagement build toward a phased **Google AdSense** transition.
- Multi-agent execution specs live in `docs/ATLAS-AND-GOOGLE-MAPS-PLAN.md`.

## 2026-11-22 · Pages is manual recovery; the collector serves current production

Vercel serves borderpulse.com. Retire automatic Pages builds from main pushes
and collector dispatches, while preserving the collector, history, current-data
API, newest-backup rewrite and existing production publisher. Keep the Pages
workflow as a manual recovery tool, not a continuously current second site.
Its retained artifact becomes stale; recovery requires a fresh validated build,
successful deployment, readback and explicit DNS approval. If Pages resumes
production, its data-publication trigger must be restored intentionally. This
supersedes the automatic Pages-dispatch requirement from August 6 and the
first-week parallel-host instructions from September. Details and evidence are
in `docs/REFRESH-OPERATIONS.md`. Do not silence genuine collector/production
alerts to eliminate obsolete-host notices.

## 2026-11-07 · Claude may merge BorderPulse PRs Sebastian approves in chat

`.claude/settings.json` allows one command, `gh api -X PUT repos/sbc1-code/borderpulse/pulls/*/merge*`, so an automated check does not block a merge Sebastian approved. It does not grant approval: Claude still merges only after Sebastian says so in the conversation. It covers this repo only, not DIGITO. Remove the file to revoke.

## 2026-11-07 · Every link between lane-aware pages carries the lane

Extends the 2026-10-27 rule that a chosen lane is navigation context. Links from a crossing, card or share section to Best time, and Best time's return link, pass the validated lane key through `withLane()`. The Best time series stays Standard and is labeled as such when another lane is selected; it is not filtered or relabeled by lane.

## 2026-11-02 · Lane comparisons describe retained fetches

Do not infer a usual lane advantage from repeated fetches or call values current just because retrieval is fresh. Display both source clocks and actual historical coverage; mark an archive stale after 24 hours without a retained fetch. Earlier snapshots were normalized before duplicate-row repair and raw responses are unavailable: retain an explicit incompleteness caveat rather than claim they were reconstructed. Counts and percentages describe those stored fetches only.

## 2026-11-02 · Lane flip counts need normalized lane snapshots, not the Standard-only archive

`snapshot-history.json` keeps only Standard `current_wait_time`, so Ready, SENTRI, and Ready pedestrian comparisons use the existing full-history walk of normalized `public/data/crossings.json`. These are not raw CBP bodies and cannot recover values omitted by the older duplicate-row normalizer. Each fetch counts once if both usable lane values exist; repeated fetches may repeat the same underlying source report. Hours group port-local retrieval time. Show actual retained dates and descriptive counts/percentages, never a usual/never or probability claim. The collector requests a 30-day lookback, but a retained artifact may be older: its coverage and stale state must remain visible. Failure to write the summary must not block the CBP snapshot.

## 2026-11-02 · Spanish home is one indexable entry, not a translated URL tree

Search engines need a Spanish document for the home page. `/es/` is that entry: its own lang, title, description, canonical and reciprocal hreflang with `/`. Shared crossing URLs stay one address with the in-page language preference. This does not open per-crossing or best-time Spanish duplicates while query evidence is still thin.

## 2026-11-02 · The no-JS home snapshot is not frozen to the last site build

Vercel publishes the app daily and on application changes, so HTML baked at build time can lag the live CBP fetch by hours. The no-JS home frame reads `/snapshot/`, which on Vercel is the existing cached CBP function rendered as HTML. GitHub Pages, the rollback host, keeps the snapshot file written by that data deploy. The frame is labeled as a published snapshot and keeps the retrieval time. It does not add a collector or rebuild the site on every data commit.

## 2026-10-30 · The crossing map uses the existing BorderPulse design

The map is an ordinary BorderPulse page. Its presentation inherits the existing shell, type, surfaces, controls and blueprint map language; a separate cinematic visual identity is no longer the target. Keep useful geography, explicit clocks, lane comparisons, honest replay and user-entered driving arithmetic. Entry points belong in the existing navigation/dashboard and relevant crossing pages. This correction awaits exact-head review before release.

## 2026-10-29 · Automatic blog reports use a narrow verified grammar

The owner approved a BorderPulse-only automatic blog experiment. Start with
AI-assisted templates for measured historical Standard northbound wait changes,
not unsupported generated news or policy advice. Publish EN/ES together only
when reproducible evidence and existing release checks pass, disclose machine
authorship and preserve `humanEdited: false`. Skip weak/duplicate evidence.
No LLM runtime credential or API spend is added. The existing manual news and
legacy AI-draft review gates remain; see `docs/DAILY-BLOG-PILOT.md` for scope,
schedule, audit and rollback.

## 2026-10-27 · A chosen lane is navigation context, not a historical data filter

Use a validated URL lane key across local comparison, crossing and sharing.
Missing lane reports never fall back to Standard or crossing-wide summary
numbers. The existing aggregate and browser-history series remain Standard;
label them and do not compare a SENTRI/Ready/pedestrian report with those series.
Canonical SEO URLs remain the existing query-free crossing identity.

## 2026-10-22 · Verified capability and current lane reports answer different questions

The existence of a pedestrian comparison page must survive a missing current
report at a verified pedestrian crossing. Preserve Progreso International Bridge
230901 and Santa Teresa 240801 by exact port identity, backed by the official
sources in the refresh runbook. Do not infer Donna's capability from the Progreso
name, copy another crossing's report, or manufacture zero waits. Availability,
closures and freshness still gate recommendations. Keep other ports' existing
behavior until separately sourced; this two-port exception is not full curation.

## 2026-10-22 · Deferred content must evaluate confidence when it actually opens

A usable snapshot can expire while an optional chunk is downloading, while a
page remains open without a successful response, or while the browser is offline.
The expanded dashboard summary must evaluate the existing retrieval policy on
its current render clock, then keep dated readings and controls available with
neutral interpretation when confidence is lost. Keep the per-minute reevaluation
local to this optional view and announce the confidence transition, not every
minute of age. A fresh response restores interpretation immediately. Do not
change feed validation, retrieval thresholds or gate budgets for this correction.

## 2026-10-22 · A patched dependency candidate must also pass the performance gate

The first Router 7.18.4 candidate cleared both runtime audit entries but
exceeded the existing entry budget. A bounded follow-up loads the existing
closed summary/chart on request and removes unused local wrapper construction,
with explicit loading/failure handling and EN/ES keyboard/recovery regressions.
The full local release suite now passes under the unchanged budget. Release
still requires green remote CI and served-app verification. Do not raise the
budget, move bytes to another eagerly required chunk to hide them, or change
unrelated build packages merely to reduce the advisory count. First summary
opening has a measured cold-network cost; reports remain usable throughout.

## 2026-10-22 · Historical weekday medians are not live observations

The anomaly feed's lowest_today scans 30-day weekday buckets, and sunday_spike
always describes Sunday evenings. Render typed evidence with its actual day,
nonempty sample count and source dates; never reuse generated Right now copy
or a retained first-detection date as Last checked. Invalid evidence gets a
neutral unavailable state. Preserve dated history without imposing a new
live-feed expiry rule or changing detector thresholds.

## 2026-10-21 · Browser persistence is optional and saved preferences are untrusted

A blocked localStorage accessor or a parsed non-array favorite value must not
break crossing decisions. Normalize saved preferences, keep temporary language
and theme choices usable, and report favorite-write failure without emitting
a success event. Describe the existing rounded-coordinate storage accurately;
do not add data collection or change consent, ads or security settings.

## 2026-10-21 · Route transitions must not inherit another page's schema

Mark generated route schema with its canonical URL and remove it when that
canonical changes. Keep it during same-route data/language updates and retain
shared schema. Synchronize Twitter and Open Graph previews. This bounded
cleanup does not promise schema regeneration for every client-side route.

## 2026-10-13 · Camera coverage cannot substitute nearby roads for inspection queues

Use an explicit camera-area picker and distinguish embedded crossing views,
Caltrans U.S. road approach views, and external official source pages. Areas
with no verified source show that state instead of defaulting to El Paso.
Keep canonical port identity: the Pharr source is not Anzalduas. Camera source
review establishes provenance, not current playback or lane-specific conditions.

## 2026-10-13 · Camera access belongs on the homepage

The owner could not find feeds from the preview homepage. Give cameras their
own visible entry beside local-area selection, with explicit El Paso–Juárez
coverage and an inline bridge/view picker. Reuse the existing player and
disclosures; selecting a view remains the only action that loads the provider,
and bridge changes/collapse remove playback.

## 2026-10-13 · Local decisions lead; published reports remain useful without JS

Use familiar names as display/search aliases, preserving canonical CBP identity.
Keep the border-wide chart available behind a disclosure and make local area
selection shareable without creating duplicate indexable URLs. Deliver visible,
timestamped HTML inside the React root on the homepage and crossing pages;
createRoot replaces it with the refreshing app. Do not hide different report
content for crawlers, imply a published snapshot is live, or expand thin SEO
routes while current query/ranking evidence is unavailable.

## 2026-10-13 · Local comparisons use eligible lanes; cameras load on request

The owner requested competitor-inspired crossing features. Compare named
corridors and the same northbound lane type without estimating total trip time.
Suppress comparative winners on stale/unknown retrievals or unavailable hours;
camera views are orientation, not proof of lane-specific conditions. Load the
public YouTube player only after a user selects a camera; use official-source
and provider fallback links. Real alerts/community reports remain separate
backend work and do not override the ban on non-delivering notification CTAs.

Short log of *why* something is the way it is. Append-only. Future-you (or
the AI you're collaborating with) reads this when "wait, why did we…"
comes up.

Format: date · one-line decision · short why.

---

## 2026-09-29 · Publish Vercel bundles daily from GitHub Actions

The 15-minute collector and Pages rollback remain intact. Vercel current waits
use the cached CBP function; bundled history, FX and generated routes publish
daily plus application changes. Build in GitHub Actions and upload prebuilt
output, keeping automatic Vercel Git builds disconnected. Publication rejects
stale or inconsistent collector data; a failed gate leaves the previous site
available. Preview is the default and activation requires an approved scoped
credential. Production/domain changes remain a separate decision. Target $0
additional monthly spend; do not pause the shared Vercel team and DIGITO.

---

## 2026-09-29 · Evaluate Vercel with a public-app preview

Keep the existing GitHub Pages site and automatic ads while testing Vercel.
Vercel builds use the same Vite app plus a CBP endpoint with five minutes of CDN cache and up to ten further minutes of stale revalidation;
the client retains the last successful reading and falls back to the published
static snapshot with its original timestamp when the endpoint fails. A compact
30-day snapshot artifact makes historical aggregates independent of build-host
Git history. Do not connect every data commit to a Vercel build: the scheduled
writer runs too often for that to be a cost-controlled default. A production
domain move needs a production-equivalent preview, usage review, and owner
approval first.

---

## 2026-08-20 · Freshness thresholds come from measured delivery, not the cron

Issue #58 asked for stale/fresh thresholds "derived from the configured
15-minute refresh cadence". That would have been wrong and would have
recreated the exact bug it was meant to fix.

fetch-cbp.yml requests */15, but GitHub throttles scheduled runs. Measured
across 80 consecutive committed snapshots: p50 38, p75 45, p90 55, p95 63,
max 102 minutes. 68% of gaps exceed 30 minutes during entirely healthy
operation. A 15-minute-derived threshold would have flagged stale data two
thirds of the time, which is why the previous time-based banner was deleted
as noise in the first place.

Thresholds live in src/lib/trustState.js: fresh <= 45, aging 45-90,
stale > 90. There is a regression test asserting p90 delivery never reads as
stale. If the cadence or GitHub's throttling changes, re-measure with
`git log --format=%H -- public/data/crossings.json` before moving them.

Related: the dashboard headline is a MEDIAN, not a mean. Live sample of 33
reporting ports ran mean 35 against median 15, a 133% overstatement from a
tail of 90-170 minute ports. Anything labelled "typical" must be a median;
StatsOverview may keep its mean because it is labelled "Average wait".

---

## 2026-08-20 · No alerts feature until there is somewhere to run it

Removed rather than reworded. The feature was evaluated only while the
dashboard route was mounted, so it could not notify anyone who was not already
looking at the site, and browsers throttle background timers anyway. Visiting
/alerts to check your alerts unmounted the dashboard and stopped evaluation
entirely.

A client-only "alert" is a contradiction. The honest options were Web Push with
a server (rules out the zero-backend architecture) or Periodic Background Sync
(Chromium-only, requires PWA install, no iOS at all — which is most of this
audience standing at a bridge). Neither is worth it for a feature nobody asked
for.

If alerts come back, they need a real delivery channel first. Do not reintroduce
a Notify Me button that only works while the page is open, and do not describe
anything as an alert unless it can reach someone who has closed the tab.

---

## 2026-08-20 · Staying on React Router 6, with the two advisories accepted by ID

`npm audit` cannot reach zero without React Router 6 -> 7, a semver-major
migration. Both outstanding advisories were checked against this codebase and
neither is reachable: the SSR one needs a hydration path this app does not have
(`createRoot`, and prerender is string templating), and the open-redirect one
needs a `<Link to>` or `navigate()` target that starts with a backslash, which
cannot happen because every dynamic target in `src/` has a hardcoded path
prefix and there are no `useNavigate()` calls at all.

So the migration would buy zero security and risk real routing regressions on
a live site. Accepted instead, in `scripts/check-audit.mjs`.

Important: the gate excuses them by **GHSA advisory ID, not package name**. If
it excused `react-router` wholesale it would also swallow a future critical in
the same package, which is the exact failure the gate exists to catch.

Revisit if either premise breaks — if SSR is added, or a bare `to={value}` /
`navigate(value)` appears. Then do the v7 migration rather than widening the
gate.

---

## 2026-08-19 · Crossing identity is pinned in code, not read from the CBP feed

CBP substitutes whole rows for the same bridge: `240202` "El Paso - Paso Del
Norte (PDN)" becomes `202401` "Paso Del Norte", and back. A 200-snapshot
sample did not catch them together, so this was treated as something dedupe
could not arbitrate. The 2026-11-02 feed shows that sample was incomplete;
see the later note. Identity pinning still stands. Since slugs come from
names, the crossing's URL moved on its own.

`SLUG_ALIASES` was the wrong layer: it aliases *slugs* while the instability is
in *port numbers*, so every rename needed a new manual entry, and
`prerender.mjs` skips an alias when it equals the canonical slug, meaning those
aliases self-cancelled exactly when they were needed.

Identity (`port_number`, `name`, `state`) now comes from `PINNED_PORTS` in
`src/lib/portIdentity.js`. The feed still supplies all live data. `BASE_OVERRIDES`
covers every published crossing so a rename cannot move a URL again.

Do not "simplify" this by deriving slugs from names again. That has now cost
the project three times: the orphaned `presidio` aggregate, the Paso Del Norte
404, and ~22% of deploys.

Note the port-grouping in `canonicalKey()` applies ONLY to the two legacy
duplicates. Substitution pairs already match a shared name rule; forcing them
through port-grouping bypasses those rules and orphans sibling rows (cargo lots,
Cross Border Express) that are meant to merge into the parent.

---

## 2026-08-16 · BorderPulse is a standalone product surface

Remove all DIGITO attribution and outbound catalog links from BorderPulse.
Visitors come for border-crossing intelligence, and the unrelated cross-promotion
adds cognitive overhead without helping that job. This supersedes the 2026-05-26
Digito-ecosystem linking decision.

## 2026-08-06 · Reliability and current-page quality gate SEO expansion

Do not mass-produce `/best-time/:slug/:day` or other programmatic variants
yet. Search Console shows real demand (102,223 impressions and 1,836 clicks in
the latest 28-day window), but the existing cohort averages 1.8% CTR, many
best-time pages have only early impressions, and the promoted hub currently
crashes. Restore fresh-data delivery, recommendation accuracy, route smoke
coverage, indexing, and useful-action measurement first. Expand only after the
current cohort earns sustained impressions and downstream use.

## 2026-08-06 · One workflow owns Pages; data refreshes explicitly dispatch it

This supersedes the 2026-07-02 shared-`pages`-group note below. `deploy.yml` is
the sole Pages deployer; `fetch-cbp.yml` must not deploy directly. Because a
push made with the workflow `GITHUB_TOKEN` does not start another workflow,
the fetch job must explicitly dispatch `deploy.yml` after a changed, validated
snapshot is pushed. Issue #57 owns implementation and two-cycle verification.

## 2026-07-27 · Pool along hours, never across days

Density fixes must not buy samples with signal. Weekday/weekend pooling was
the obvious way to thicken the aggregate grid and it is rejected on measured
grounds: the within-Mon-Fri spread of day medians is 25 min, 2.5x the Sat-Sun
spread of 10 min, because Monday is the heaviest day and Friday the lightest
at most ports. Day-of-week is the product's core signal. Neighbouring hours,
by contrast, are highly autocorrelated, so the hour axis is where widening is
cheap. The window is adaptive (target 6 samples, cap +/-2h) so well-supported
cells keep their exact hourly value; a fixed wide window flattens peaks and
misplaces them. If you change the bucketing, re-measure coverage, distortion
AND peak localisation before shipping. Do not pick a scheme from intuition.

## 2026-07-27 · Derived counts never come from pooled cells

A pooled cell reuses each observation in up to five neighbouring hours, so any
document-level count summed from `by_hour` is inflated ~4x. `sample_count` and
`overall_median` accumulate from raw observations. This matters because
`build-rankings.mjs` gates inclusion on `sample_count`.

## 2026-07-27 · Any workflow that builds the site must clone full history

`build-aggregates.mjs` derives the 30-day window from `git log`, so the
build is only as correct as the clone depth. When `fetch-cbp.yml` took over
deployment, its shallow checkout silently truncated every aggregate to ~2
samples for weeks while the Action stayed green. If a workflow runs
`npm run build`, it needs `fetch-depth: 0`. Repo is 1,838 commits / 26 MB;
the clone cost is not worth optimizing against this failure mode.

## 2026-07-27 · Generated data directories are rebuilt, never appended

`public/data/aggregates/` is wiped and rewritten each run. Files there ship
from `public/` and are consumed by directory scan, so a stale slug left by
a CBP rename keeps being served and can outrank live pages. `presidio.json`
survived three months that way and ended up the sole entry in `rankings.json`
pointing at a 404. Anything generated per-slug gets the same treatment.

## 2026-07-27 · One sample is not a recommendation

The `(day, hour)` confidence floor lives in `src/lib/aggregates.js` as
`MIN_CELL_SAMPLES` and nowhere else. It was previously duplicated across
five call sites at 1, with fallbacks that dropped the floor entirely when
nothing qualified, which is strictly worse than showing nothing, because
it publishes the noisiest cell with the most confident wording. Pickers
now return null and the UI renders its existing sparse state. Set to 2 as
a floor the current data density can support; raising it requires
re-bucketing first, not just changing the constant.

## 2026-05-29 · Normalize CBP locale + refuse empty snapshots

CBP serves its public `bwtpublicmod` feed in Spanish or English depending on
server-side locale, and it flipped to Spanish on 2026-05-29 with no warning,
breaking the English-only `border === 'Mexican Border'` filter. Rather than
chase the locale, `fetch-cbp.mjs` now normalizes every field we depend on
(`border`, `port_status`, lane `operational_status`) from either language to
canonical English, so the pipeline is language-agnostic going forward. Paired
with a hard floor (`MIN_CROSSINGS = 35`): if the deduped count collapses, the
script throws instead of overwriting `crossings.json`. A near-empty publish is
never correct, so the right failure mode is keeping the last-good data and
failing loudly (the Action's deduped failure-issue step), not shipping zeros.

## 2026-05-29 · Remove visible API docs, keep data feeds as implementation

The `/api` page framed BorderPulse as if it had a supported developer API,
but the site is a static consumer product and those JSON files are primarily
its own data layer. Keep `/data/*.json` because the dashboard, embeds, and
build scripts depend on them. Remove the visible API nav/docs surface and
redirect old `/api` inbound links to `/methodology`, which explains the data
model without inviting API-product expectations.

## 2026-05-26 · Active products must link back into the Digito ecosystem

BorderPulse is the live traffic asset, but Digito is the product umbrella.
The site should not bury that relationship in a tiny logo-only attribution.
Use explicit links such as "More Digito tools" so visitors can move from a
single utility into the broader catalog. Digito must also link back to each
active product from `/tools`.

## 2026-05-25 · CI failures auto-file deduped issues, never live in Gmail

A 4-day BorderPulse data outage went undetected because the only signal was
GitHub Action failure emails sitting in a Gmail inbox of 275K messages.
Added a `failure()` step on every scheduled workflow that opens a labeled
issue on first failure and suppresses follow-ups until the issue is closed.
First-class visibility on the Engineering board; no more "I saw the email
and forgot." Workflow slugs are themselves labels (`fetch-cbp`,
`anomaly-scan`, `fetch-news`) so each pipeline has its own dedup lane.

## 2026-05-25 · Vite + @vitejs/* must move together in Dependabot

Plugin-react@6 needs vite@^8; a solo bump of either breaks `npm ci`.
Grouped them in `.github/dependabot.yml` so a future major-version PR
includes both. Majors still ignored until an explicit migration sprint.

## 2026-04-27

- **No personal-brand framing on `/about`.** The site reads as a project,
  not as a person. Future content should follow this.
- **No "we don't / never / ever" privacy promises.** Describe what's
  running today (Umami anonymous, opt-in ads, localStorage) without
  locking in commitments the project might ethically revisit later.
- **No `hello@borderpulse.com` references** until that inbox actually
  exists. Same rule for any other contact path.
- **Embed pages are `noindex` and `Disallow: /embed/`** — meant for
  iframe use on third-party sites, not for search-result competition
  with the canonical `/crossing/:slug` pages.
- **Card vs-typical floor lowered to `samples >= 1`** with
  `aggregate.overall_median` as fallback. Reason: 30-day rolling sample
  often gives only 1 sample per (day-of-week, hour) bucket; the original
  `samples >= 3` floor filtered the comparison off every card. Not
  statistically clean but the alternative was no signal at all.
- **Code-split leaf routes** even though we're a small SPA. Reason:
  embed iframes get fetched on third-party sites and shouldn't pull
  the full app for a sidebar widget.
- **Trip planner deferred.** Needs a design pass on input shape +
  confidence model + mobile UX before code. Spawning an agent cold
  would yield a half-baked feature.
- **Markdown (not Notion) for project state on this repo.** AI tools
  read/edit markdown directly; Notion requires copy-paste. Migrate
  if the repo gets a collaborator or ROADMAP hits ~50 open items.
- **Stop promising "every 15 minutes" cadence anywhere.** GitHub
  Actions free-tier cron is throttled in practice (workflow scheduled
  `*/15` fires every 60–90 min). Site-wide language is now
  "refreshed regularly" or "scheduled cron". Migrate to a more
  reliable scheduler (Cloudflare cron / external) only if cadence
  becomes a competitive blocker.
- **Stale-data banner removed.** A user can't do anything about
  data being 30 min old, and the banner was firing constantly.
  Per-card `updated_at` is enough freshness signal.
- **No email capture until a newsletter actually exists (2026-06-11).**
  Removed all signup forms (footer, sticky banner, blog inline) and the
  Buttondown client. This extends "no fake contact paths": collecting
  subscribers for a newsletter nobody is writing is the same false
  promise. Re-add only when issues are actually being sent.

- **Pages deployments are serialized via a shared concurrency group
  (2026-07-02).** deploy.yml and fetch-cbp.yml both share group `pages`
  with `cancel-in-progress: false`. Concurrent Pages deployments from the
  two workflows kill each other with "Deployment failed, try again later"
  (proven when a push-triggered deploy and a dispatched fetch ran at the
  same time). Don't split them back into separate groups, and don't set
  cancel-in-progress back to true (it would kill mid-flight fetch runs).

## 2026-07-03 · Aggregates are port-local; never compare browser-now to buckets

`by_hour` buckets in `/data/aggregates/*.json` are in the PORT's local
day/hour and each file carries a `timezone` field. Any "what bucket is
it right now" lookup must use `nowInTz(aggregate.timezone)` or
`nowInPortTz(crossing)` from `crossingMeta.js`, never bare
`new Date().getDay()/getHours()` (browser tz) or `getUTC*` (the old,
wrong bucketing). Blog prose that quotes specific hours must be
computed from the port-local aggregates.

## 2026-07-03 · URL canon is trailing-slash

GitHub Pages serves `/dir/` with 200 and 301s `/dir` onto it. All
generated canonicals/sitemap/hreflang/RSS/internal nav links use the
trailing-slash form. New link-emitting code should too.

---

## 2026-08-18 · Best-time recommendations require an eligible operating hour

Official CBP hours are now a hard eligibility filter for every generated and
runtime "best time" recommendation. Hour buckets use half-open boundaries: the
opening hour is eligible when the full hour is open, while the closing hour is
not. Overnight schedules spill into the following local day. Ambiguous,
malformed, or seasonally unresolved schedules suppress the recommendation but
leave the historical heatmap visible. Issue [#65](https://github.com/sbc1-code/borderpulse/issues/65)
is the implementation record.

---

*Append a new section the next time a non-obvious decision lands.*

## 2026-10-06 · Accept Tailwind 4 browser floor to clear publication blockers

The owner approved the tested Tailwind 4 migration and production release with
Safari 16.4+, Chrome 111+ and Firefox 128+ as the support floor. The current
braces advisory has no supported patched release on the reviewed Tailwind 3
dependency paths. Remove those paths through the supported integration and
patch source-map-js to 1.2.2; keep the existing security/data/bundle gates rather
than widening exceptions or forcing unrelated major upgrades. Older-browser
support is not claimed.

## 2026-10-11 · San Ysidro siblings cannot replace its main port

This supersedes the San Ysidro/PedWest substitution and CBX-merge assumptions
in the August 19 identity decision. The official raw feed now demonstrably
contains main San Ysidro (250401), PedWest (250407) and Cross Border Express
(250409) together with different hours, status and reports. Main San Ysidro
uses only its own row, even when reports are pending. A missing main row
fails closed instead of substituting another facility's status or lane waits.

## 2026-10-11 · Keep fixed route advice separate from rolling charts

Rolling CBP charts do not support permanent hour-specific route rules. The
San Ysidro/Otay Mesa guides now send current decisions to the timestamped
comparison, with lane eligibility and extra driving time considered; original
publication dates remain visible alongside dated corrections.

## 2026-10-12 · Keep ad-slot diagnostics bounded and distinct from network reports

The existing Umami wrapper receives only `ad-slot-diagnostic` with fixed slot
and state enums, once per state per mounted dashboard slot. Script completion,
DOM content and foreground container geometry can help locate loading failures,
but none proves that a creative loaded or that a billable impression occurred.
Missing Umami or browser observers undercount; there is no queue, retry or new
ad request. Use the publisher's reports for actual network totals and revenue.
The change retains the existing placement, provider and disclosure.


## 2026-10-12 · Remove the stale FAQ from the shared HTML shell

The homepage FAQPage was copied to unrelated routes and described paused
southbound estimates as active. Remove that single node rather than add runtime
schema management. Keep visible homepage answers, route-specific FAQ generation,
other structured data, canonical/hreflang behavior and JSON script escaping.
This scoped correctness fix does not promise search or rich-result improvements;
other prerender/runtime schema lifecycle issues need separate review.


## 2026-10-12 · Retrieval time cannot establish a lane report's age

A fresh CBP fetch can contain older clock-only lane reports. Show the supplied
lane update_time separately from fetched_at, and describe snapshot freshness
as retrieval freshness rather than Live. Do not infer a report date, midnight
rollover or DST occurrence from the feed export date. Existing snapshot stale
thresholds and fallback timestamps remain unchanged.


## 2026-10-27 · Historical lowest hours are not remaining-today advice

A lowest median over the complete port-local weekday may identify a past hour.
Keep that statistic and its existing sample/operating-hours filters, but label
it historical, say that it may have passed, and offer current reports nearby.
Do not imply a forecast or a best remaining departure time (narrowed on
2026-12-01: a gated next-hour direction card is allowed). All-week prerender
aggregates keep their distinct scope; no browser-local weekday labels on the
multi-port index. This copy/UX candidate awaits exact-head release approval.

## 2026-10-29 · Separate generative editorial work from guarded publication

PR #154 is a deterministic reporting foundation, not completion of the requested
AI-driven daily editorial workflow. A cloud scheduled assistant may research,
synthesize and review routine factual content, then submit one source bundle
through the existing authenticated GitHub file connector. A reviewed receiver
performs mechanical evidence/release checks; it does not pretend that a schema
proves semantic entailment. No extra authoring schedule, model credential or
public-repo export of local account authentication is added by the receiver.
Activation waits for the actual cloud source/tool/connector dry run.

## 2026-10-30 · Add the crossing console alongside the proven dashboard

The first corridor console is a lazy, reversible route for San Ysidro/Otay, not a dashboard replacement. Current data uses existing trust/availability guards; Standard-only historical observations are a separate, on-request replay. User-entered driving time supports explicit arithmetic, not routing or forecasting. Preserve existing editorial and publication paths; release follows exact-head review and QC.

## 2026-11-02 · Co-occurring CBP rows keep the reported lane

The raw `bwtpublicmod` feed saved 2026-11-02 contains both port numbers for Ysleta (`240104` and `240203`) and for the other pinned substitution pairs. Identity stays pinned. When both rows are present, a reported wait outranks an empty or Update Pending row. `Lanes Closed` and `N/A` stay on the lane so a closed lane is not stored as a blank one. San Ysidro still does not take PedWest or Cross Border Express waits. This supersedes the co-occurrence claim in the 2026-08-19 identity note.

## 2026-11-09 · Backup data reads the collector feed through a same-origin rewrite

The bundled `/data/crossings.json` only refreshes on Vercel deploys, so as a fallback it could be most of a day old. `vercel.json` rewrites `/data/latest/crossings.json` to the collector's committed file on GitHub `main`, and the client keeps whichever valid backup is newer. Same origin, so no CORS and no new client-side host; GitHub already hosts the code and the Pages rollback. If GitHub is unreachable the bundled copy still serves. "Nothing loaded" is a separate `unavailable` state, never labeled as saved data.

## 2026-11-10 - Keep all three home filters and Popular border crossings (Umami, last 30 days)

- Filters: region tabs logged 83 uses and the crossing-area dropdown 77, out of about 2.35k visits. Both are used at similar rates, so neither is cut. Search use is not tracked (no free text is sent), so there is no evidence either way for it. Revisit only with a no-text search-use count.
- Popular border crossings stays: 3 of the 20 most recent `crossing-open` events came from it, and 98% of visitors arrive from search engines, so its internal links matter more than the repetition costs.
- Context for priorities: the home page is 25% of visitors. The prescription-medication blog post is 41% and crossing pages most of the rest. Main-screen polish reaches a minority of visitors; crossing pages and the blog-to-waits path reach the majority (blog-to-waits: 7 events against 617 post visitors).

## 2026-11-10 - Ads follow readers onto crossing pages and guides

Adsterra reported 21 impressions and $0.03 for Nov 5 to 9 from the single home-page slot, while 75% of visitors land on guides and crossing pages that loaded no ad. The same native placement now renders below the answer on crossing pages and guides; long guides can opt into one mid-article slot instead of the end slot. Never above the wait, never in embeds, one container per page. The dormant Google switch in `DashboardAd` still covers only the dashboard slot; these pages use `AdsterraBanner` directly.

## 2026-11-10 - Do not commit build-regenerated files from a local build

`npm run build` runs prebuild scripts that rewrite `public/` outputs (aggregates, rankings, stats, sitemap lastmod, RSS, OG cards, blog index). Every deploy regenerates them, and the data bot owns the data files, so commits from a local build only add noise (PRs #184-#187 included them by mistake; production was unaffected). Run `git checkout -- public/` before committing unless the change is meant to edit a `public/` file.

## 2026-11-10 - Light-mode slate-500 is one notch darker for AA contrast

Stock `slate-500` (#62748e) measured 4.47:1 on the light page background, just under 4.5:1, on every page. Light mode overrides `--color-slate-500` to #5e7088 (4.75:1) instead of editing hundreds of class names; `.dark` restores the stock value so dark mode does not lose contrast.

## 2026-11-10 - One commercial spot per page

A page carries a sponsor card or a network ad, never both, and always below the answer. A sponsor replaces the Adsterra unit on its pages. Sponsors are configured in `src/lib/sponsors.js`, one per port or guide, always labeled Sponsored/Patrocinado with the "has not evaluated" line. Sponsor copy states facts only (name, city, links); no medical or price claims in Border Pulse's voice.

## 2026-11-10 - Sponsor traffic is measured in three steps, and only those are claimed

Sponsor reporting counts what the existing Umami property records: clicks on the sponsor card (`sponsor-click`), visits to the sponsor's site that arrive with `utm_source=borderpulse`, and taps on that site's contact buttons by source. The WhatsApp button opens a prefilled, editable message naming Border Pulse so the business can see the source in its own inbox. Booked appointments and revenue are outside what is measured, so reports do not state them. The sponsor's site reports into the same Umami property (the plan allows one site); filter by hostname when reading Border Pulse numbers.

## 2026-11-11 - Self-serve sponsor listings before 2 to 3 paying sponsors

The roadmap said to wait for 2 to 3 paying sponsors before a self-serve page. Sebastian approved building it now so businesses can buy without a call. A listing is one business per category per city, $99/month through a Stripe Payment Link. Every paid listing is reviewed before it is added to `src/lib/sponsors.js`, and refunded if not approved. Rotation is by day, not per view, so prerendered pages and the client agree. Business offers are shown attributed to the business and with an end date.

## 2026-11-11 - City pages carry several labeled sponsors; one checkout link per spot

City pages are directories, so they list one labeled sponsor per category instead of following the one-spot-per-page rule, and they carry no network ad. Each open spot has its own Stripe Payment Link with a one-purchase limit, so a spot cannot be sold twice without a server or webhook. After a sale, remove that slot from `SLOT_CHECKOUT` (it then shows as reserved), review the listing, then add the sponsor or refund. If a sponsor cancels, create a fresh link for the slot. Rare edge: two checkouts already open at the same moment can both complete; the second is refunded under the review promise.
- 2026-11-14: GFM enabled in the MDX pipeline (`remark-gfm`, dev dependency, owner-approved) so markdown tables in guides render as tables. Before this, `| a | b |` rendered as literal text on six live guides.
- 2026-11-30: Tool pages (best time, compare, walk or drive, lane flip, atlas, guide index) carry the one commercial spot through `PageAdSlot`, below the answer; a port sponsor replaces the ad where the page is about one port. Embeds, city directories, the sponsor sales page, privacy/about/methodology and the corridor pilot stay ad-free.
- 2026-11-30: Widget code is an iframe plus a visible plain HTML link (`<a href=".../crossing/:slug/">Name border wait times</a> by Border Pulse`). A link inside an iframe belongs to the iframe's own document, so only the outer link credits Border Pulse on the host page. The host-page link stays free of UTM tags; only clicks inside the widget are tagged. City widgets use the sponsor `CITIES` list so the credit lands on the city pages that carry listings.
- 2026-11-30: Prescription guide CTR test. Before: 109 clicks, 9,286 impressions, 1.2% CTR, average position 6.6 (Search Console, Nov 1-28, 2026). Read the same URL over the 28 days after the merge; keep the new title if CTR is up and position held.
- 2026-12-01: Rio Grande City and Roma share one day-trip guide instead of two. The bridges are about 15 miles apart on U.S. 83 and the same places serve both, so each place lists the drive from both bridges. US side only: Tamaulipas is Level 4.
- 2026-12-02: Search titles stay within 60 characters and descriptions within 160. The brand suffix is dropped before meaning is. Crawlable crossing links use the crossing's search heading, except the 15 ports in `scripts/fixtures/frozen-search-snippets.json`, which keep their old anchors until that window ends so the measurement isn't confounded.
- 2026-12-16: Load each clinic form in a document that excludes third-party scripts. A route change alone can leave an ad or analytics script from the previous page running alongside the form.
- 2026-12-19: Free sponsor listings for businesses that asked to be featured (owner's call), to build click proof before selling paid spots. They use the same labeled card, disclosure and click counts as paid listings. Set `until` or remove the entry to end one.
- 2026-12-19: Never show competing sponsors of the same category as separate full cards on one page (owner's rule). A guide read by people crossing at several cities (`CITY_SPLIT_GUIDES`) shows one block that splits the clinics by city label instead, so each reader picks the one for their crossing. `test-direct-sponsors` fails if two same-category sponsors list the same guide, or a city-split guide also has a single card. Geolocation to show only the nearest clinic was considered and left for later. Sponsor offers and button labels come only from the business; BorderPulse doesn't write them.
