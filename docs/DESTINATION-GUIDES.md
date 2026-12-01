# Destination guides

Guides to places worth a trip within about two hours of a crossing, on either
side of the line. They live in `src/content/blog/` as EN/ES pairs (shared
`translationKey`, pillar `traveler-tips`) and link from the crossing and city
pages of the corridor they serve.

## One guide per side, per corridor

- **US side:** `day-trips-from-<city>` / `paseos-de-un-dia-desde-<city>`.
- **Mexico side:** `day-trips-from-<mx-city>` / `paseos-de-un-dia-desde-<mx-city>`.
- **No Mexico-side guide where the advisory is Level 4** ("Do not travel"), as in
  Tamaulipas. The US-side guide says why in its own section.
- Two hours of driving from the port, measured, not guessed. Past two hours a
  place is out, however good.

## Every place gets the same facts

Under its own `##` heading, as a list:

1. **Drive from the bridge:** time and distance from the named port, from a map
   service on a named date, without the bridge wait.
2. **What it is:** one or two plain sentences.
3. **Hours** and **Cost**, as the official page lists them on the date read.
4. **Best time to go:** season and time of day, from the official page.
5. **Before you go:** closures, permits, heat, reservations.
6. **Official site:** link.

Anything not on an official page is marked as unverified in the guide or left
out. No prices, ratings or hours from third-party sites.

## Frontmatter

- `places`: one entry per place (`name`, official `url`, `country` US or MX,
  `region`, and `lat`/`lng` only when an official page gives them). Prerender turns these into a schema.org `ItemList` of
  `TouristAttraction` items (`src/lib/destinationGuides.js`).
- `travelAdvisory`: required by the schema whenever a place is in Mexico. State,
  level, the date it was checked and the travel.state.gov URL.
- `relatedCrossings`: the ports a reader would use.

## Mexico-side rules

- The guide opens with the U.S. State Department advisory for the state, quoted
  with its date and linked, inside an `<OfficialSource>` block before the first
  `##` section. `scripts/test-destination-guides.mjs` fails the build otherwise.
- Advise daytime travel and basic precautions. Never call a place safe.
- Precautions: list the advisory's own country-wide rules first (as read, quoted
  or closely paraphrased), then Border Pulse's suggestions under their own label.
  Nothing goes under the advisory's name unless the advisory says it.
- No official page describing places on the Mexican side means no Mexico-side
  guide for that town (Los Algodones); link the US-side guide instead.
- Re-read the advisory on every edit and at least monthly; update `updated`,
  `travelAdvisory.checked` and the quoted text together.

## Monetization

One commercial spot per page. Guides get the default end-of-post slot unless a
sponsor is attached in `src/lib/sponsors.js` (`sponsorForGuide`).

## Scaling to a new corridor

1. Measure drive times from the main port to each candidate.
2. Read each place's official page; record what it says and the date.
3. For Mexico, read the current advisory for the state.
4. Write EN, then ES (same facts, natural Spanish, not a word-for-word copy).
5. Add the guide slugs to the city's `tripGuides` in `src/lib/sponsors.js` so
   the crossing and city pages link to it. Where the corridor has no sponsor
   city (Eagle Pass, Hidalgo/Pharr, Tecate, Calexico, San Luis, Brownsville,
   Laredo, Del Rio, Lukeville, Douglas, Naco, Presidio, Columbus, Rio Grande City, Roma),
   add it to `TRIP_GUIDE_CORRIDORS` instead,
   with its port numbers; `tripGuideCityForPort` picks it up on the crossing
   pages. Set `tripGuides.mx.place` when the city name alone is ambiguous
   (Nogales, Sonora vs Nogales, Arizona).
6. Add the new ports to `scripts/test-destination-guides.mjs` if the corridor is new.
