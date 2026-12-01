# Next-hour wait forecast ("leave now or in an hour")

A crossing page can show one line under the live CBP answer: the standard car
line is **likely to get longer** in the next hour, or **may ease**. It is a
direction, never a number of minutes, and it only appears where that crossing's
own track record earned it. Decision: DECISIONS.md, 2026-12-01.

## Method

Built once per publish (nightly and on every app merge) by
`scripts/build-wait-forecast.mjs`, which reads `data/archive/` and writes
`public/data/wait-forecast.json` (~24 KB). The browser only looks up one cell
(`src/lib/waitForecast.js`); no statistics run per visitor.

1. **Series.** Standard passenger wait per crossing, per stored fetch, with the
   same rules as the live card (`standardPassengerWait`): closed ports, Update
   Pending, Lanes Closed, N/A and values over 360 are missing, never zero.
   Archive rows are forward-filled within a UTC day only.
2. **Cases.** Every fetch that has a reading and a reading 55 to 70 minutes
   later. The change is later minus now.
3. **Cells.** Port-local weekday or weekend, port-local hour, and the current
   wait band (under 10, 10-29, 30-59, 60-89, 90+ minutes).
4. **Call.** A cell says "rising" when at least 65% of at least 8 past cases
   grew by 5+ minutes within the hour, "easing" when 65% dropped by 5+.
   Otherwise it says nothing.
5. **Gate.** Each crossing is backtested on the last 4 full weeks, one week at a
   time, with cells built only from data before that week. A direction is
   published for a crossing only if its calls were right at least 60% of the
   time over at least 20 calls. Directions that fail are never written to the
   file, and the UI rejects them again if they appear.
6. **Freshness.** The card renders only when the snapshot is fresh (45 minutes
   or less), the standard car lane is selected, and the standard wait is a
   number.

## Why a direction and not minutes

On the archive (Apr 15 to Dec 1, 2026), no history-based minute estimate beat
"the wait stays as reported": both had a mean absolute error near 9 minutes a
hour out, and a weekday-hour median profile did worse. History does carry the
shape of the next hour in some situations, which is what the call uses.

## Backtest (published 2026-12-01, weeks of Nov 3 to Dec 1)

"Right" means the line moved 5+ minutes in the called direction within the
hour. Crossings not listed show nothing.

| Crossing | Rising: right / calls | Easing: right / calls | Cells |
| --- | --- | --- | --- |
| Puente Libre · Bridge of the Americas | 64% / 152 | 64% / 96 | 23 |
| Nogales - Mariposa | 68% / 178 | 62% / 131 | 28 |
| Brownsville - Veterans International | 74% / 156 | hidden (55%) | 19 |
| Brownsville - B&M | 64% / 153 | hidden (53%) | 18 |
| Brownsville - Gateway | 66% / 208 | hidden (51%) | 16 |
| Eagle Pass - Bridge II | 72% / 76 | hidden (45%) | 15 |
| Douglas (Raul Hector Castro) | hidden (57%) | 63% / 82 | 12 |
| Laredo - Bridge II | hidden (51%) | 79% / 57 | 11 |
| Santa Fe · Paso del Norte | 71% / 105 | hidden (8%) | 11 |
| Hidalgo/Pharr - Hidalgo | 67% / 51 | hidden (19 calls) | 10 |
| Calexico - West | hidden (42%) | 60% / 25 | 9 |
| San Ysidro | 61% / 109 | hidden (9 calls) | 9 |
| Hidalgo/Pharr - Anzalduas | 75% / 72 | hidden (16 calls) | 8 |
| Brownsville - Los Indios | 84% / 32 | hidden (47%) | 5 |
| Hidalgo/Pharr - Pharr | 73% / 73 | none | 4 |
| Andrade | hidden (10 calls) | 61% / 61 | 4 |
| Nogales - Deconcini | hidden (3 calls) | 74% / 35 | 3 |
| Tornillo · Guadalupe | hidden (12 calls) | 64% / 44 | 1 |

Hidden at every other crossing, including Otay Mesa (57% rising, 55% easing),
Calexico East, Presidio, Del Rio and the low-wait Rio Grande ports.

**Does the gate pick well?** Choosing directions on Oct 6 to Nov 3 and then
scoring Nov 3 to Dec 1: rising held at 67.6% over 1,270 calls at 11 crossings;
easing at 60.7% over 328 calls at 3. Easing is the weaker call. Run
`npm run forecast:validate` to repeat this check.

These numbers change on every rebuild. The file's `report` array has the
current figures for every crossing; `npm run forecast` prints which are shown.

## Measuring it

- Umami events: `wait-forecast-view` (card at least half on screen, once per
  crossing and direction per page load) and `wait-forecast-expand` ("How
  accurate is this?" opened). Both carry `slug` and `direction`.
- Accuracy: the gate re-scores every crossing on each rebuild, so a crossing
  whose calls stop working drops out on its own. Compare the published
  `backtest` blocks week over week.
- What would make it worth more: views per crossing-page visit, and whether
  crossing pages with the card hold visitors longer than those without.

## Limits

- Estimate from stored CBP reports, not a promise; the live CBP report stays
  primary and the card says so.
- Standard car lane only. SENTRI, Ready, pedestrian and commercial lanes get
  nothing.
- The archive only keeps rows that changed, and fetches are about 15 minutes
  apart, so a case's "an hour later" is 55 to 70 minutes.
- Holidays and events are not modeled. A cell is weekday or weekend, nothing
  finer.
