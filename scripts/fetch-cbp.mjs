#!/usr/bin/env node
/**
 * Fetches US-Mexico border wait times from CBP's official public feed
 * and writes a clean JSON snapshot to public/data/crossings.json.
 *
 * CBP feed: https://bwt.cbp.gov/api/bwtpublicmod
 * Runs on a scheduled GitHub Action.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { canonicalPortNumber, isAliasPort, pinIdentity, requiresPortCollapse } from '../src/lib/portIdentity.js';

// bwt.cbp.gov serves two endpoints with the same JSON shape:
//   /api/waittimes        — legacy, frozen on 3/26/2026 (do NOT use)
//   /api/bwtpublicmod     — current, used by the CBP Angular app
export const CBP_URL = 'https://bwt.cbp.gov/api/bwtpublicmod';
const OUT_PATH = path.join(process.cwd(), 'public', 'data', 'crossings.json');

// Minimum healthy crossing count. CBP's Mexican-border feed yields ~43 distinct
// crossings after dedupe. If we ever fall below this, something upstream broke
// (e.g. CBP relabeled/localized fields): refuse to overwrite the last-good
// snapshot rather than silently publishing an empty map. See DECISIONS.md.
export const MIN_CROSSINGS = 35;

// --- CBP localization normalization -----------------------------------------
// In May 2026 CBP's bwtpublicmod feed began returning Spanish-localized values
// ("Frontera mexicana", "Abierto", "Sin demora", ...). The feed can come back
// in either language depending on CBP's server-side locale, so we normalize
// every field we depend on to its canonical English form before processing.
// Keys are accent-stripped + lowercased; values match the strings the site and
// pre-localization snapshots were built against.
const normalizeKey = (value) =>
  (value ?? '').toString().trim().toLowerCase()
    .normalize('NFD').replace(/[̀-ͯ]/g, ''); // strip diacritics

const BORDER_MAP = {
  'mexican border': 'Mexican Border',
  'frontera mexicana': 'Mexican Border',
  'canadian border': 'Canadian Border',
  'frontera canadiense': 'Canadian Border',
};

const PORT_STATUS_MAP = {
  'open': 'Open', 'abierto': 'Open',
  'closed': 'Closed', 'cerrado': 'Closed',
};

// Lane statuses stay on the lane. "delay" / "no delay" carry reported minutes.
// "Lanes Closed" and "N/A" are explicit CBP statuses, not blank lanes.
// "Update Pending" is a row with no report yet.
const LANE_STATUS_MAP = {
  'no delay': 'no delay', 'sin demora': 'no delay',
  'delay': 'delay', 'demora': 'delay',
  'lanes closed': 'Lanes Closed', 'carriles cerrados': 'Lanes Closed',
  'update pending': 'Update Pending',
  'actualizacion pendiente': 'Update Pending', 'actualización pendiente': 'Update Pending',
  'n/a': 'N/A', 'no aplica': 'N/A',
};

const passthrough = (v) => (v ?? '').toString().trim();
const normalizeBorder = (v) => BORDER_MAP[normalizeKey(v)] ?? passthrough(v);
const normalizePortStatus = (v) => PORT_STATUS_MAP[normalizeKey(v)] ?? passthrough(v);
const normalizeLaneStatus = (v) => LANE_STATUS_MAP[normalizeKey(v)] ?? passthrough(v);
const isMexicanBorder = (p) => BORDER_MAP[normalizeKey(p?.border)] === 'Mexican Border';
const isCanadianBorder = (p) => BORDER_MAP[normalizeKey(p?.border)] === 'Canadian Border';

// CBP uses these as `crossing_name` but they're lane-type labels, not crossings.
// Drop them from the display name (they'd produce rows like "Otay Mesa - Passenger").
const LANE_TYPE_LABELS = new Set([
  'passenger', 'passengers', 'pedestrian', 'pedestrians',
  'commercial', 'commercial vehicles', 'cargo', 'auto', 'vehicular',
]);

// port_name → US state (for region filtering). CBP uses inconsistent naming
// across rows, so we match by substring too (see stateForPort below).
const PORT_STATE = {
  // California
  'San Ysidro': 'CA', 'Otay Mesa': 'CA', 'Otay Mesa Port of Entry': 'CA',
  'Tecate': 'CA', 'Calexico': 'CA', 'Andrade': 'CA',
  // Arizona
  'San Luis': 'AZ', 'Lukeville': 'AZ', 'Sasabe': 'AZ',
  'Nogales': 'AZ', 'Naco': 'AZ',
  'Douglas': 'AZ', 'Douglas (Raul Hector Castro)': 'AZ',
  // New Mexico
  'Santa Teresa': 'NM', 'Columbus': 'NM',
  // Texas
  'El Paso': 'TX', 'Fabens': 'TX', 'Fort Hancock': 'TX', 'Tornillo': 'TX',
  'Marcelino Serna': 'TX', 'Paso Del Norte': 'TX',
  'Bridge of the Americas Port of Entry': 'TX', 'BOTA CARGO FACILITY': 'TX',
  'Presidio': 'TX', 'Del Rio': 'TX', 'Eagle Pass': 'TX',
  'Laredo': 'TX', 'Gateway': 'TX',
  'Hidalgo/Pharr': 'TX', 'Hidalgo': 'TX', 'Pharr': 'TX',
  'Progreso': 'TX', 'Rio Grande City': 'TX', 'Roma': 'TX', 'ROMA TEXAS': 'TX',
  'Brownsville': 'TX',
};

const stateForPort = (portName) => {
  if (!portName) return null;
  if (PORT_STATE[portName]) return PORT_STATE[portName];
  // Fuzzy fallback — first known prefix match.
  const lower = portName.toLowerCase();
  for (const [k, v] of Object.entries(PORT_STATE)) {
    if (lower.startsWith(k.toLowerCase())) return v;
  }
  return null;
};

const parseLane = (lane, sourceUpdatedAt) => {
  if (!lane) return null;
  const status = normalizeLaneStatus(lane.operational_status);
  if (!status) return null;
  const delay = parseInt(lane.delay_minutes, 10);
  const open = parseInt(lane.lanes_open, 10);
  // A blank open-count on Lanes Closed or N/A is not a report of zero lanes.
  // Coercing it to 0 makes map and comparison copy call the lane closed,
  // including for N/A. Leave the count empty unless CBP sent a number.
  const explicit = status === 'N/A' || status === 'Lanes Closed';
  return {
    status,
    delay_minutes: Number.isFinite(delay) ? delay : null,
    lanes_open: Number.isFinite(open) ? open : (explicit ? null : 0),
    update_time: lane.update_time || null,
    source_updated_at: sourceUpdatedAt || null,
  };
};

// A reported minute, including a reported zero. Closed, N/A, and pending
// lanes are not minutes.
const reportedMinutes = (lane) => {
  if (!lane || typeof lane !== 'object') return null;
  const status = String(lane.status || '').trim().toLowerCase();
  if (status !== 'delay' && status !== 'no delay') return null;
  if (typeof lane.delay_minutes !== 'number' || !Number.isFinite(lane.delay_minutes)) return null;
  if (lane.delay_minutes < 0) return null;
  return lane.delay_minutes;
};

const EXPLICIT_LANE_STATUS = new Set(['Lanes Closed', 'N/A']);

const LANE_KEYS = [
  'passenger_standard',
  'passenger_ready',
  'passenger_sentri',
  'pedestrian_standard',
  'pedestrian_ready',
  'commercial_standard',
  'commercial_fast',
];

// Reported minutes outrank an explicit status, which outranks Update Pending
// or a missing lane. Equal rank keeps the row already chosen.
const laneRank = (lane) => {
  if (reportedMinutes(lane) != null) return 3;
  if (EXPLICIT_LANE_STATUS.has(lane?.status)) return 2;
  if (lane) return 1;
  return 0;
};

const preferLane = (current, incoming) => (
  laneRank(incoming) > laneRank(current) ? incoming : (current ?? null)
);

const statusFromDelay = (minutes) => {
  if (minutes == null) return 'unknown';
  if (minutes < 15) return 'good';
  if (minutes < 45) return 'moderate';
  return 'heavy';
};

const cleanCrossingName = (raw) => {
  const s = (raw || '').trim();
  if (!s) return '';
  if (LANE_TYPE_LABELS.has(s.toLowerCase())) return '';
  return s;
};

const mapPort = (p) => {
  const sourceUpdatedAt = [p.date, p.time].filter(Boolean).join(' ') || null;
  const passenger_standard = parseLane(p.passenger_vehicle_lanes?.standard_lanes, sourceUpdatedAt);
  const passenger_sentri = parseLane(p.passenger_vehicle_lanes?.NEXUS_SENTRI_lanes, sourceUpdatedAt);
  const passenger_ready = parseLane(p.passenger_vehicle_lanes?.ready_lanes, sourceUpdatedAt);
  const pedestrian_standard = parseLane(p.pedestrian_lanes?.standard_lanes, sourceUpdatedAt);
  const pedestrian_ready = parseLane(p.pedestrian_lanes?.ready_lanes, sourceUpdatedAt);
  const commercial_standard = parseLane(p.commercial_vehicle_lanes?.standard_lanes, sourceUpdatedAt);
  const commercial_fast = parseLane(p.commercial_vehicle_lanes?.FAST_lanes, sourceUpdatedAt);

  const primaryDelay = reportedMinutes(passenger_standard);

  const portName = (p.port_name || '').trim();
  const crossingName = cleanCrossingName(p.crossing_name);
  const fullName = portName && crossingName && portName.toLowerCase() !== crossingName.toLowerCase()
    ? `${portName} - ${crossingName}`
    : (portName || crossingName);

  const state = stateForPort(portName);

  return {
    id: p.port_number,
    cbp_id: p.port_number,
    port_number: p.port_number,
    name: fullName,
    port_name: portName,
    crossing_name: crossingName,
    state,
    border: normalizeBorder(p.border),
    hours: p.hours,
    port_status: normalizePortStatus(p.port_status),
    construction_notice: p.construction_notice || null,
    updated_at: `${p.date} ${p.time}`,
    current_wait_time: primaryDelay,
    status: statusFromDelay(primaryDelay),
    lanes: {
      passenger_standard,
      passenger_sentri,
      passenger_ready,
      pedestrian_standard,
      pedestrian_ready,
      commercial_standard,
      commercial_fast,
    },
  };
};

// Canonical-name map — CBP has multiple rows for the same physical crossing
// under slightly different labels (e.g. "Marcelino Serna" = "Tornillo",
// "Paso Del Norte" alone = "El Paso - Paso Del Norte (PDN)").
const CANONICAL = [
  { test: /marcelino\s*serna|tornillo/i, key: 'tornillo' },
  { test: /paso\s*del\s*norte/i, key: 'pdn' },
  { test: /bridge\s*of\s*the\s*americas|\bbota\b/i, key: 'bota' },
  { test: /ysleta|zaragoza/i, key: 'ysleta' },
  { test: /stanton/i, key: 'stanton' },
  { test: /otay\s*mesa/i, key: 'otay-mesa' },
  { test: /san\s*ysidro/i, key: 'san-ysidro' },
  { test: /^roma/i, key: 'roma' },
  { test: /cargo|facility/i, key: '__cargo__' }, // deprioritize cargo-only rows
];

const canonicalKey = (row) => {
  // These are distinct facilities in one source family, even if CBP renames one.
  if (['250401', '250407', '250409'].includes(String(row.port_number))) return 'san-ysidro';
  // Legacy duplicate port numbers (see portIdentity.js `collapse`) group with
  // their real twin by port number, because their NAMES differ too much to hit
  // a shared rule below ("B&M Bridge" vs "Brownsville - B&M"). Applied to both
  // sides of the pair so they land in the same group.
  // Substitution pairs are deliberately NOT handled here: both spellings
  // already match the same rule below, and short-circuiting would orphan the
  // sibling rows that are meant to merge into the parent.
  if (requiresPortCollapse(row.port_number)) {
    return `port:${canonicalPortNumber(row.port_number)}`;
  }

  const blob = `${row.port_name} ${row.crossing_name}`;
  for (const { test, key } of CANONICAL) {
    if (test.test(blob)) return key;
  }
  return (row.port_name + '|' + (row.crossing_name || '')).toLowerCase().trim();
};

// Score a row for which non-lane fields to keep (hours, status, name).
// A reported minute beats a lane object that is only Update Pending.
// Presence alone used to prefer the empty duplicate: it still had a
// passenger_standard object, while Lanes Closed had been dropped.
const rowScore = (r) => {
  let s = 0;
  if (reportedMinutes(r.lanes?.passenger_standard) != null) s += 100;
  for (const key of LANE_KEYS) {
    if (reportedMinutes(r.lanes?.[key]) != null) s += 10;
    else if (EXPLICIT_LANE_STATUS.has(r.lanes?.[key]?.status)) s += 1;
  }
  if (r.name && r.name.includes(' - ')) s += 1;      // prefer "City - Crossing"
  if (/cargo|facility/i.test(r.name || '')) s -= 10; // cargo-only → last
  return s;
};

// Dedupe strategy: group by canonical key, keep the highest-scoring row's
// hours and port status, then keep the better report for each lane.
// A reported minute wins over Lanes Closed, N/A, or Update Pending.
const dedupe = (rows) => {
  const groups = new Map();
  for (const r of rows) {
    const k = canonicalKey(r);
    const arr = groups.get(k) || [];
    arr.push(r);
    groups.set(k, arr);
  }
  const keep = [];
  for (const [key, arr] of groups) {
    if (key === 'san-ysidro') {
      // CBP publishes the main crossing, PedWest and Cross Border Express
      // together. A named sibling can outscore the main row while reports
      // are pending, but its hours, closure and lane waits are not those of
      // the main crossing. Never promote or merge sibling facility data.
      const main = arr.find(row => String(row.port_number) === '250401');
      if (!main) {
        throw new Error('Refusing to substitute a San Ysidro sibling: main port 250401 is missing');
      }
      keep.push({ ...main, lanes: { ...main.lanes } });
      continue;
    }
    arr.sort((a, b) => {
      const score = rowScore(b) - rowScore(a);
      if (score) return score;
      // Same evidence: keep the canonical row's hours and port status.
      const alias = Number(isAliasPort(a.port_number)) - Number(isAliasPort(b.port_number));
      if (alias) return alias;
      return String(a.port_number).localeCompare(String(b.port_number));
    });
    const winner = { ...arr[0], lanes: { ...arr[0].lanes } };
    for (const sib of arr.slice(1)) {
      for (const key of LANE_KEYS) {
        winner.lanes[key] = preferLane(winner.lanes[key], sib.lanes?.[key]);
      }
    }
    const minutes = reportedMinutes(winner.lanes.passenger_standard);
    winner.current_wait_time = minutes;
    winner.status = statusFromDelay(minutes);
    keep.push(winner);
  }
  return keep;
};

export function createCbpPayload(data, { fetchedAt = new Date().toISOString() } = {}) {
  if (!Array.isArray(data)) throw new Error('CBP response was not an array');

  const rawMexican = data.filter(isMexicanBorder);
  // Identity (port_number / name / state) comes from the pinned table, never
  // from the feed. CBP substitutes rows; see src/lib/portIdentity.js.
  const mexican = dedupe(rawMexican.map(mapPort)).map(pinIdentity);

  // Fail-safe: never overwrite the last-good snapshot with a near-empty one.
  // A sudden collapse means CBP changed the feed (labels/locale) and the maps
  // above need updating, so surface it loudly (non-zero exit fails the Action and
  // opens a tracking issue) instead of silently publishing an empty map.
  if (mexican.length < MIN_CROSSINGS) {
    throw new Error(
      `Refusing to write crossings.json: ${mexican.length} Mexican-border crossings ` +
      `after dedupe (expected >= ${MIN_CROSSINGS}). ` +
      `Raw Mexican rows from CBP: ${rawMexican.length}; total feed rows: ${data.length}. ` +
      `If raw rows look healthy, CBP likely relabeled/localized fields again; ` +
      `update the normalization maps in scripts/fetch-cbp.mjs. Last-good snapshot left intact.`,
    );
  }

  // Fail closed on a duplicate identity. If CBP ever starts publishing waits on
  // a port we collapse as legacy, this throws instead of silently merging two
  // physical crossings into one card.
  const seenPorts = new Set();
  for (const c of mexican) {
    if (seenPorts.has(c.port_number)) {
      throw new Error(
        `Refusing to write crossings.json: duplicate port_number ${c.port_number} after ` +
        `identity pinning. Two rows collapsed onto one canonical port. Review ` +
        `PINNED_PORTS in src/lib/portIdentity.js. Last-good snapshot left intact.`,
      );
    }
    seenPorts.add(c.port_number);
  }

  return {
    source: 'U.S. Customs and Border Protection',
    source_url: CBP_URL,
    fetched_at: fetchedAt,
    count: mexican.length,
    crossings: mexican,
  };
}

// --- Canadian border (collected and archived, not yet shown on the site) ---
// CBP publishes its northern ports in the same feed. They are stored outside
// public/ so the site keeps serving the Mexican-border snapshot unchanged,
// while day-by-day history builds up for future US-Canada pages.
export const CANADA_OUT_PATH = path.join(process.cwd(), 'data', 'canada', 'crossings.json');
// The northern feed held 30 rows on Nov 2, 2026 (fixture). Below this, keep
// the last good file rather than writing a collapsed one.
export const MIN_CANADA_CROSSINGS = 20;

// port_name -> US state for the northern ports CBP lists.
const NORTHERN_STATE = {
  'Blaine': 'WA', 'Lynden': 'WA', 'Sumas': 'WA',
  'Sweetgrass': 'MT', 'Pembina': 'ND', 'International Falls': 'MN',
  'Detroit': 'MI', 'Port Huron': 'MI', 'Sault Ste. Marie': 'MI',
  'Buffalo/Niagara Falls': 'NY', 'Alexandria Bay': 'NY', 'Massena': 'NY',
  'Ogdensburg': 'NY', 'Champlain': 'NY',
  'Highgate Springs': 'VT', 'Derby Line': 'VT', 'Norton': 'VT',
  'Jackman': 'ME', 'Houlton': 'ME', 'Calais': 'ME', 'Madawaska': 'ME',
};

export function createCanadaPayload(data, { fetchedAt = new Date().toISOString() } = {}) {
  if (!Array.isArray(data)) throw new Error('CBP response was not an array');
  const seen = new Set();
  const crossings = [];
  for (const row of data.filter(isCanadianBorder)) {
    const mapped = mapPort(row);
    const id = String(mapped.port_number ?? '');
    // One row per CBP port number; a repeat is skipped, never merged.
    if (!id || seen.has(id)) continue;
    seen.add(id);
    crossings.push({ ...mapped, state: NORTHERN_STATE[mapped.port_name] ?? null });
  }
  if (crossings.length < MIN_CANADA_CROSSINGS) {
    throw new Error(
      `Refusing to write the Canada snapshot: ${crossings.length} Canadian-border crossings ` +
      `(expected >= ${MIN_CANADA_CROSSINGS}). Last-good file left intact.`,
    );
  }
  return {
    source: 'U.S. Customs and Border Protection',
    source_url: CBP_URL,
    border: 'Canadian Border',
    fetched_at: fetchedAt,
    count: crossings.length,
    crossings,
  };
}

async function main() {
  console.log(`Fetching ${CBP_URL}...`);
  const res = await fetch(CBP_URL, { headers: { 'User-Agent': 'borderpulse.com/1.0 (static-fetch)' } });
  if (!res.ok) throw new Error(`CBP fetch failed: HTTP ${res.status}`);
  const data = await res.json();
  const payload = createCbpPayload(data);

  await fs.mkdir(path.dirname(OUT_PATH), { recursive: true });
  await fs.writeFile(OUT_PATH, JSON.stringify(payload, null, 2));
  console.log(`Wrote ${payload.count} Mexican-border crossings → ${OUT_PATH}`);

  // The northern snapshot must never block the Mexican one.
  try {
    const canada = createCanadaPayload(data, { fetchedAt: payload.fetched_at });
    await fs.mkdir(path.dirname(CANADA_OUT_PATH), { recursive: true });
    await fs.writeFile(CANADA_OUT_PATH, JSON.stringify(canada, null, 2));
    console.log(`Wrote ${canada.count} Canadian-border crossings → ${CANADA_OUT_PATH}`);
  } catch (error) {
    console.warn(`[canada] skipped: ${error.message}`);
  }
}

// The Vercel public endpoint imports the parser without triggering a file write.
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((err) => { console.error(err); process.exit(1); });
}
