#!/usr/bin/env node
// Permanent wait-time archive.
//
// Every collector commit already keeps the full normalized feed in Git
// history, but nothing on the site reads past 30 days. This materializes that
// history as one CSV per UTC day under data/archive/, so it stays readable
// without walking thousands of commits, and keeps growing.
//
// - All seven lanes, not only Standard: one row per port and lane, written
//   only when that lane's report changes during the day (status, minutes,
//   lanes open, CBP update time or source time). The first fetch of each day
//   writes every lane, so each day file stands on its own.
// - Completed days are written once and never rewritten. Today and
//   yesterday are rebuilt from history on every run, so late commits land.
// - Missing older days are backfilled from Git history, a few per run, so no
//   single collector run gets slow. --backfill-all removes that cap.
// - Needs complete Git history, like build-snapshot-history.mjs. It refuses
//   to run in a shallow clone, where a day could be silently incomplete.
// - Outside public/, so it never ships in the site bundle.
// - A failure here must not block the CBP snapshot: by default errors are
//   logged and nothing is written. --strict exits non-zero instead.

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const defaultRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const DATA_FILE = 'public/data/crossings.json';
export const ARCHIVE_DIR = 'data/archive';
export const LANES = [
  'passenger_standard', 'passenger_ready', 'passenger_sentri',
  'pedestrian_standard', 'pedestrian_ready',
  'commercial_standard', 'commercial_fast',
];
export const COLUMNS = [
  'fetched_at', 'port_number', 'canonical_port', 'lane', 'status',
  'delay_minutes', 'lanes_open', 'update_time', 'source_updated_at', 'port_status',
];
const DEFAULT_BACKFILL_PER_RUN = 30;
// A snapshot fetched just before midnight UTC can be committed after it.
const LATE_COMMIT_MS = 2 * 60 * 60 * 1000;

function gitRunner(root) {
  return (args) => execFileSync('git', args, {
    cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trim();
}

export function utcDay(iso) {
  return new Date(iso).toISOString().slice(0, 10);
}

export function dayFile(day, archiveDir = ARCHIVE_DIR) {
  const [y, m] = day.split('-');
  return `${archiveDir}/${y}/${m}/${day}.csv`;
}

// Second archive for CBP's northern ports (see createCanadaPayload).
export const CANADA_SOURCE = {
  dataFile: 'data/canada/crossings.json',
  archiveDir: 'data/archive-canada',
  description: 'CBP wait reports for US-bound lanes at Canadian-border ports, retained by the BorderPulse collector. One CSV per UTC day; a row is written when a lane report changes. Values are as stored after BorderPulse normalization, not raw CBP responses.',
};

function csvCell(value) {
  if (value === null || value === undefined) return '';
  const s = String(value);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

// Parse one stored crossings.json body. Returns null for anything unusable so
// one malformed commit never takes the archive down.
export function parseSnapshot(raw) {
  let doc;
  try { doc = JSON.parse(raw); } catch { return null; }
  const t = doc?.fetched_at ? new Date(doc.fetched_at) : null;
  if (!t || Number.isNaN(t.getTime()) || !Array.isArray(doc.crossings)) return null;
  return { fetched_at: t.toISOString(), crossings: doc.crossings };
}

// Rows for one day: every lane on the day's first fetch, then only changes.
export function dayRows(snapshots, canonical = (p) => p) {
  const ordered = [...snapshots].sort((a, b) => a.fetched_at.localeCompare(b.fetched_at));
  const last = new Map();
  const rows = [];
  for (const snap of ordered) {
    for (const c of snap.crossings) {
      const port = String(c.port_number ?? '');
      if (!port) continue;
      for (const lane of LANES) {
        const l = c.lanes?.[lane];
        // Very old snapshots without lanes still carry the Standard wait.
        const report = l ?? (lane === 'passenger_standard' && typeof c.current_wait_time === 'number'
          ? { status: c.status ?? null, delay_minutes: c.current_wait_time }
          : null);
        if (!report) continue;
        const values = [
          report.status ?? null,
          typeof report.delay_minutes === 'number' ? report.delay_minutes : null,
          typeof report.lanes_open === 'number' ? report.lanes_open : null,
          report.update_time ?? null,
          report.source_updated_at ?? c.updated_at ?? null,
          c.port_status ?? null,
        ];
        const key = `${port}|${lane}`;
        // source_updated_at is the feed's export clock and moves on every
        // fetch, so it is stored but does not count as a change.
        const signature = JSON.stringify([values[0], values[1], values[2], values[3], values[5]]);
        if (last.get(key) === signature) continue;
        last.set(key, signature);
        rows.push([snap.fetched_at, port, canonical(port), lane, ...values]);
      }
    }
  }
  return rows;
}

export function toCsv(rows) {
  return `${[COLUMNS, ...rows].map((r) => r.map(csvCell).join(',')).join('\n')}\n`;
}

function listCommits(git, dataFile = DATA_FILE) {
  const out = git(['log', '--format=%H %cI', '--', dataFile]);
  return out.split('\n').filter(Boolean).map((line) => {
    const [sha, date] = line.split(' ');
    return { sha, time: new Date(date).getTime() };
  });
}

export function buildArchive({
  root = defaultRoot, now = new Date(), includeCurrent = false,
  backfillPerRun = DEFAULT_BACKFILL_PER_RUN, canonical = (p) => p, log = console.log,
  allowShallow = false, // tests only
  dataFile = DATA_FILE, archiveDir = ARCHIVE_DIR,
  description = 'CBP wait reports retained by the BorderPulse collector. One CSV per UTC day; a row is written when a lane report changes. Values are as stored after BorderPulse normalization, not raw CBP responses.',
} = {}) {
  const git = gitRunner(root);
  if (!allowShallow && git(['rev-parse', '--is-shallow-repository']) === 'true') {
    throw new Error('Shallow clone: the archive needs complete Git history (fetch-depth: 0)');
  }
  const commits = listCommits(git, dataFile);
  // A brand-new source has no committed history yet; today's file can still be
  // built from the working copy.
  if (!commits.length && !includeCurrent) throw new Error(`No commits touch ${dataFile}`);

  const today = utcDay(now.toISOString());
  const yesterday = utcDay(new Date(now.getTime() - 86400000).toISOString());
  // A day can hold snapshots committed shortly after its midnight, so the day
  // before each commit counts as a candidate too.
  const commitDays = new Set(commits.flatMap((c) => [
    utcDay(new Date(c.time).toISOString()), utcDay(new Date(c.time - LATE_COMMIT_MS).toISOString()),
  ]));
  const indexPath = path.join(root, archiveDir, 'index.json');
  let previousIndex = {};
  try { previousIndex = JSON.parse(fs.readFileSync(indexPath, 'utf8')); } catch { previousIndex = {}; }
  // Candidate days already checked and found to hold no snapshot.
  const knownEmpty = new Set(previousIndex.empty_days ?? []);
  const exists = (day) => fs.existsSync(path.join(root, dayFile(day, archiveDir)));
  const missing = [...commitDays].filter((d) => d < yesterday && !exists(d) && !knownEmpty.has(d)).sort();
  const backfill = backfillPerRun === Infinity ? missing : missing.slice(0, backfillPerRun);
  const days = [...new Set([...backfill, yesterday, today])];

  const outputs = new Map();
  const dayStats = {};
  for (const day of days) {
    const start = Date.parse(`${day}T00:00:00Z`);
    const end = start + 86400000;
    const bySnapshot = new Map();
    for (const c of commits) {
      if (c.time < start || c.time >= end + LATE_COMMIT_MS) continue;
      let snap;
      try { snap = parseSnapshot(git(['show', `${c.sha}:${dataFile}`])); } catch { snap = null; }
      if (snap && utcDay(snap.fetched_at) === day) bySnapshot.set(snap.fetched_at, snap);
    }
    if (includeCurrent && day === today) {
      let current = null;
      try { current = parseSnapshot(fs.readFileSync(path.join(root, dataFile), 'utf8')); } catch { current = null; }
      if (current && utcDay(current.fetched_at) === day) bySnapshot.set(current.fetched_at, current);
    }
    if (!bySnapshot.size) {
      if (day < yesterday) knownEmpty.add(day);
      continue;
    }
    const snaps = [...bySnapshot.values()];
    const rows = dayRows(snaps, canonical);
    const csv = toCsv(rows);
    outputs.set(dayFile(day, archiveDir), csv);
    const times = snaps.map((s) => s.fetched_at).sort();
    dayStats[day] = {
      file: dayFile(day, archiveDir), snapshots: snaps.length, rows: rows.length,
      bytes: Buffer.byteLength(csv), first: times[0], last: times.at(-1),
    };
  }

  // Index of every day on disk, including days built in earlier runs.
  const allDays = { ...(previousIndex.days ?? {}), ...dayStats };
  for (const day of Object.keys(allDays)) {
    if (!outputs.has(dayFile(day, archiveDir)) && !exists(day)) delete allDays[day];
  }
  const sorted = Object.fromEntries(Object.entries(allDays).sort(([a], [b]) => a.localeCompare(b)));
  const totals = Object.values(sorted).reduce((t, d) => ({
    days: t.days + 1, snapshots: t.snapshots + d.snapshots, rows: t.rows + d.rows, bytes: t.bytes + d.bytes,
  }), { days: 0, snapshots: 0, rows: 0, bytes: 0 });
  const index = {
    source: dataFile,
    description,
    columns: COLUMNS,
    lanes: LANES,
    first_commit_day: [...commitDays].sort()[0] ?? today,
    pending_backfill_days: missing.length - backfill.length,
    empty_days: [...knownEmpty].sort(),
    totals,
    days: sorted,
  };

  // Write only after everything above succeeded.
  for (const [file, csv] of outputs) {
    const abs = path.join(root, file);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, csv);
  }
  fs.mkdirSync(path.dirname(indexPath), { recursive: true });
  fs.writeFileSync(indexPath, `${JSON.stringify(index, null, 1)}\n`);
  log(`[archive] wrote ${outputs.size} day files (${backfill.length} backfilled, ${index.pending_backfill_days} still pending); ${totals.days} days, ${totals.rows} rows, ${(totals.bytes / 1e6).toFixed(1)} MB on disk`);
  return { written: [...outputs.keys()], index };
}

async function main() {
  const args = process.argv.slice(2);
  const strict = args.includes('--strict');
  const perRunArg = args.find((a) => a.startsWith('--backfill-per-run='));
  try {
    const canada = args.includes('--source=canada');
    const { canonicalPortNumber } = await import(path.resolve(defaultRoot, 'src/lib/portIdentity.js'));
    buildArchive({
      ...(canada ? CANADA_SOURCE : {}),
      includeCurrent: args.includes('--include-current'),
      backfillPerRun: args.includes('--backfill-all') ? Infinity
        : perRunArg ? Number(perRunArg.split('=')[1]) : DEFAULT_BACKFILL_PER_RUN,
      // Port identity pinning covers the Mexican border only.
      canonical: canada ? (p) => String(p) : (p) => String(canonicalPortNumber(p)),
    });
  } catch (error) {
    console.error(`[archive] skipped: ${error.message}`);
    if (strict) process.exitCode = 1;
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main();
}
