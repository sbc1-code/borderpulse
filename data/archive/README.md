# Wait-time archive

Every CBP wait report the BorderPulse collector has kept, one CSV per UTC day
(`YYYY/MM/YYYY-MM-DD.csv`), written by `scripts/build-wait-archive.mjs` on each
collector run. `index.json` lists each day with its snapshot count, row count,
size and first/last fetch time.

- **Rows:** one per port and lane. A lane gets a row on the day's first fetch
  and again only when its status, minutes, lanes open, CBP update time or port
  status changes. The feed's export clock (`source_updated_at`) is stored but is
  not a change by itself.
- **Lanes:** `passenger_standard`, `passenger_ready`, `passenger_sentri`,
  `pedestrian_standard`, `pedestrian_ready`, `commercial_standard`,
  `commercial_fast`.
- **Ports:** `port_number` is what the stored snapshot carried; `canonical_port`
  is the pinned identity from `src/lib/portIdentity.js`.
- **Source:** the normalized `public/data/crossings.json` in Git history, not
  raw CBP responses. Snapshots stored before the November 2 duplicate-row repair
  carry that older normalization (see DECISIONS.md, 2026-11-02).
- **Completed days are written once.** Today and yesterday are rebuilt each run.
  Older missing days are backfilled from Git history, 30 per run.

The next-hour forecast reads it at build time (`scripts/build-wait-forecast.mjs`,
see docs/WAIT-FORECAST.md). The site's charts still use the rolling 30-day
`public/data/snapshot-history.json`.
