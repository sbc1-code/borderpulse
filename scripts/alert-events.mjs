#!/usr/bin/env node
// Collector step: compares the crossings.json a run just published with the
// one before it, and hands any wait drops to the alert function, which decides
// who (if anyone) is notified. Authenticates with this workflow's GitHub OIDC
// token, so no secret is stored for it. Never fails the collector run.
//
//   node scripts/alert-events.mjs <commit_sha>          send
//   node scripts/alert-events.mjs <commit_sha> --dry    print events only
import { execFileSync } from 'node:child_process';
import { alertEvents } from '../src/lib/waitAlerts.js';
import { buildSlugMap } from '../src/lib/slugs.js';
import { crossingDisplayName } from '../src/lib/crossingNames.js';
import { DISPATCH_AUDIENCE } from './lib/alerts/github-oidc.mjs';

const ENDPOINT = process.env.ALERTS_DISPATCH_URL || 'https://borderpulse.com/api/alerts?action=dispatch';

function readAt(ref) {
  try {
    return JSON.parse(execFileSync('git', ['show', `${ref}:public/data/crossings.json`], { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 }));
  } catch {
    return null;
  }
}

// Adds the public slug and EN/ES names the alert text needs.
export function describeEvents(previous, current) {
  const { portToSlug } = buildSlugMap(current?.crossings || []);
  const byPort = new Map((current?.crossings || []).map((c) => [String(c.port_number), c]));
  return alertEvents(previous, current)
    .filter((e) => portToSlug[e.port])
    .map((e) => ({
      ...e,
      slug: portToSlug[e.port],
      name: { en: crossingDisplayName(byPort.get(e.port), 'en'), es: crossingDisplayName(byPort.get(e.port), 'es') },
    }));
}

// docs/CROSSING-FEATURES.md: on stale or missing data, send nothing. A drop is
// only real between two readings taken close together.
export const MAX_SNAPSHOT_GAP_MS = 45 * 60_000;
export function snapshotsComparable(previous, current) {
  const a = Date.parse(previous?.fetched_at);
  const b = Date.parse(current?.fetched_at);
  return Number.isFinite(a) && Number.isFinite(b) && b > a && b - a <= MAX_SNAPSHOT_GAP_MS;
}

// During one UTC hour a day the function also clears expired signups, so
// those runs call it even with no events.
export function inHousekeepingWindow(now = new Date()) {
  return now.getUTCHours() === 9;
}

async function githubToken() {
  const { ACTIONS_ID_TOKEN_REQUEST_URL: url, ACTIONS_ID_TOKEN_REQUEST_TOKEN: bearer } = process.env;
  if (!url || !bearer) throw new Error('No GitHub OIDC token available (needs permissions: id-token: write)');
  const res = await fetch(`${url}&audience=${encodeURIComponent(DISPATCH_AUDIENCE)}`, { headers: { Authorization: `Bearer ${bearer}` } });
  if (!res.ok) throw new Error(`OIDC token request returned ${res.status}`);
  return (await res.json()).value;
}

async function main() {
  const [sha, flag] = process.argv.slice(2);
  if (!sha) { console.log('[alerts] no commit, nothing to compare'); return; }
  const current = readAt(sha);
  const previous = readAt(`${sha}^`);
  if (!current || !previous) { console.log('[alerts] could not read both snapshots, skipping'); return; }
  const events = snapshotsComparable(previous, current) ? describeEvents(previous, current) : [];
  if (!snapshotsComparable(previous, current)) console.log('[alerts] readings too far apart or undated, no drops counted');
  console.log(`[alerts] ${events.length} lane drop(s) through an alert level`);
  if (flag === '--dry') { console.log(JSON.stringify(events, null, 2)); return; }
  if (!events.length && !inHousekeepingWindow()) return;
  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { Authorization: `Bearer ${await githubToken()}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ events }),
    signal: AbortSignal.timeout(115_000),
  });
  const text = await res.text();
  console.log(`[alerts] dispatch ${res.status} ${text.slice(0, 400)}`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((error) => { console.log(`[alerts] skipped: ${error.message}`); });
}
