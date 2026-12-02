# Working notes for AI agents on this repo

This file is auto-loaded by Claude Code when a session starts in this
directory. If you're a different AI (Codex, ChatGPT in browser, etc.)
that *isn't* auto-loading this — read it manually first.

## Catch-up ritual (start of every session)

Before doing anything else, read these three files:

1. **CHANGELOG.md** — what shipped, by date. Tells you the latest state.
2. **ROADMAP.md** — what's next, what's deferred, what's already live.
3. **DECISIONS.md** — *why* things are the way they are. Don't unwind a
   decision listed there without flagging it.

If the user just says **"what's new"** or **"catch me up"** or
**"what's next"** — the answer comes from those three files plus
`git log --oneline -10`. Don't ask the user to re-explain.

## End-of-session ritual

- Commit and push everything that matters. If it's not on `origin/main`,
  it didn't happen — the next session won't see it.
- Append today's shipped work to **CHANGELOG.md** under a date heading
  (Added / Fixed / Performance / etc.).
- If a non-obvious decision was made, append a one-liner to
  **DECISIONS.md**.
- Move shipped backlog items in **ROADMAP.md** from "Next up" to
  "Shipped" (or strike-through). Add new follow-up items if any
  surfaced.
- Leave the working tree clean (`git status` shows nothing modified
  except intentional artifacts).
- A local `npm run build` rewrites generated files under `public/`. Run
  `git checkout -- public/` before committing unless you meant to edit one
  (see DECISIONS.md 2026-11-10).

## Quick repo facts

- **Hosted on Vercel** at borderpulse.com; IONOS remains registrar/DNS.
  The apex and www cutover is verified in issue #101. Actions builds and
  uploads prebuilt output daily at 08:17 UTC and on application changes;
  data-only commits do not deploy to Vercel. Current waits use its cached CBP
  endpoint. Two scheduled production observations and first-week cost review
  remain pending. `production-health.yml` checks the live site nightly and
  after each publish, and opens an `[ops]` issue on failure.
  **GitHub Pages is manual recovery only.**
  `.github/workflows/deploy.yml` remains the sole Pages deployer
  (`concurrency: pages`), with `workflow_dispatch` only. Its existing site
  becomes stale between recovery runs. A successful fresh build and an
  explicitly approved DNS change are required before using Pages as production.
- **Scheduled CBP refresh** uses `.github/workflows/fetch-cbp.yml`.
  The external scheduler requests quarter-hour runs; the GitHub cron remains
  a fallback. Those commits use `chore(data): refresh ...` and no longer
  dispatch a Pages deployment. Requested cadence is not measured delivery.
- **`fetch-depth: 0` is load-bearing for the collector**, which materializes
  `public/data/snapshot-history.json`. Site builds read that explicit artifact
  and can use shallow clones. Never regenerate history from a shallow clone.
  The daily Vercel publisher is independent of the 15-minute data writer;
  see `docs/REFRESH-OPERATIONS.md` for activation and rollback gates.
- **Vite + React + Tailwind + shadcn/ui.** Every route is code-split
  via `React.lazy`, home included. What a page downloads up front (entry,
  its imports, the route's chunk) is budgeted per route in
  `scripts/check-bundle-size.mjs` and enforced by `npm test` — check
  there for the current numbers rather than trusting a figure in prose,
  which is how it drifted 16 KB unnoticed. Do not add a shared vendor
  chunk in `vite.config.js`: one carried the chart library onto every
  page (DECISIONS.md 2026-12-01).
- **Public JSON feeds** at `/data/crossings.json`, `/data/aggregates/{slug}.json`,
  `/data/timelines/...`, `/data/blog/...`, `/data/stats.json`.
- **Vercel production adds one cached official-CBP function**, plus
  `api/share.js` for shared-wait links and their preview images (no storage). No auth, database,
  SMS or email. Anything that
  needs persistence lives in browser localStorage. Anything that needs
  cron lives in GitHub Actions.
- Current-waits pages share `subscribeToBorderData`: refresh while open and
  on tab return/reconnection. The service worker leaves the live endpoint
  to the CDN; timestamped static/browser fallback belongs to `dataService`.

## Constraints to respect

These are listed in DECISIONS.md but worth surfacing here too:

- **No personal-brand framing.** The site reads as a project, not a person.
- **No forward-looking privacy promises** ("we don't / never / ever").
  Describe what's running today, not what we commit to do/not-do tomorrow.
- **No fake contact paths.** `hello@borderpulse.com` exists since
  2026-11-30 (forwards to the owner) and is used by the clinic request
  form. Any other contact path or CTA still needs real infra behind it.
- **Embed pages are `noindex`** — they're for iframe use, not search
  competition with the canonical `/crossing/:slug` pages.
- **Branches and worktrees:** when running multiple agents in parallel,
  each gets its own worktree under `.claude/worktrees/`. Coordinate file
  ownership in the brief or you'll hit merge conflicts.

## When in doubt

Ask the user before:
- Pushing destructive git commands (`reset --hard`, `push --force`,
  `branch -D`).
- Adding new npm dependencies or third-party services (analytics,
  email, anything that loads remote scripts).
- Making promises in user-facing copy. Default to descriptive language.
- Wiring up auth, accounts, or anything that holds user data
  server-side.
