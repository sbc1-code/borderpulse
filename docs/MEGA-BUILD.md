# Mega build: one-time Claude API data articles

A manual GitHub Actions job (`.github/workflows/mega-build.yml`) that uses the owner's Claude API credits once, before 2026-12-10, to write bilingual "best time to cross" data articles for the high-search crossings that had none. It opens a pull request; nothing publishes until that PR is merged.

## What it writes

12 topics in `scripts/mega-build/manifest.json`, each an English and a Spanish article (24 pages): Nogales Mariposa, Progreso and Donna, Eagle Pass, Laredo, Brownsville, Anzalduas, Bridge of the Americas, Santa Teresa, Tornillo, San Luis, Douglas, Del Rio. Picked from Search Console crossing impressions (Nov 1-28) for crossings with no best-time article. Topics whose files already exist are skipped, so a second run only fills gaps.

## How the figures stay true

- `scripts/lib/mega-build.mjs` computes a fact sheet per topic from the committed CBP aggregates: lightest and heaviest hours, medians by day, the lightest and heaviest day-hour cells, sample counts. Cells under the site's 5-sample floor, and hours outside the port's published operating hours, are left out, so a closed port never reads as a short wait. Crossings with under 500 samples are dropped from a topic.
- The model writes prose only (title, description, lead, body). The notice, charts, sources, AI disclosure and State Department advisory are fixed by script.
- A checker rejects any number not in the fact sheet, any link other than the topic's own crossing and best-time pages, HTML or JSX, written-out URLs, dashes, and the words safe or seguro. A rejected draft gets one retry with the reasons; a second failure writes nothing.
- Each fact sheet is published at `/data/mega-build/<topic>.json` and linked from its article. `build-blog-index` re-runs the check on every build, so a later hand edit that adds an unchecked figure fails the build. To edit an article freely, set `source: human` and `humanEdited: true`.
- Ads: the generated MDX contains no ad components; the blog layout's own slot applies, the same as the existing best-time articles.

## Cost and safety caps

- Model: Claude Opus 5.5 by default ($4 input, $20 output per million tokens), Sonnet 5.5 optional ($2 / $10).
- One call per topic writes both languages. Expect about $0.10 to $0.25 per topic, so roughly $1.50 to $4 for all 12. Worst case per topic (two attempts at the 16,000-token output limit) is about $0.72.
- `max_usd` (default 10) is a hard cap: the job stops before any call that could cross it. `max_pages` (default 24) caps pages.
- The job refuses to call the API after 2026-12-10 (`MEGA_LAST_DAY`).

## Running it

1. Add the repository secret `ANTHROPIC_API_KEY` (Settings, Secrets and variables, Actions). The key never appears in code or logs.
2. Actions, "Mega build (one-time Claude API pages)", Run workflow. Leave "Dry run" ticked the first time: it lists the pages and the cost cap without calling anything.
3. Run again with "Dry run" unticked. The job writes the pages, builds and tests the site, and opens a PR with the list and the spend.
4. Review the PR. Merging publishes.

PRs opened by a workflow token may not start the usual checks on their own; this job runs the same `npm run build` and `npm test` before opening the PR.
