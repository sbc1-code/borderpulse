// "My crossing": the crossing someone checks every trip, one tap away.
//
// The saved list itself stays in borderPulse_favorites (port numbers, in the
// order they were saved) so crossings saved before this existed carry over.
// The first saved crossing is "my crossing". This module keeps a small copy
// of that one crossing's slug and name, so the site shell can link straight
// to it without loading the CBP feed first, and remembers the lane the person
// last chose.
//
// The lane is only ever applied to links built from it (the My crossing tab
// and card). A plain URL still means the standard lane: the URL stays the
// source of truth, including on Back.
import { useEffect, useState } from 'react';
import { readStorage, writeStorage } from './browserStorage.js';
import { LOCAL_LANES } from './laneContext.js';

export const MY_CROSSING_KEY = 'borderPulse_myCrossing';
export const SAVED_LANE_KEY = 'borderPulse_lane';

const isPort = (value) => typeof value === 'string' && /^\d{6}$/.test(value);
const isSlug = (value) => typeof value === 'string' && /^[a-z0-9-]{2,80}$/.test(value);

export function parseMyCrossing(raw) {
  try {
    const value = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (!value || !isPort(value.port) || !isSlug(value.slug)) return null;
    return {
      port: value.port,
      slug: value.slug,
      name: typeof value.name === 'string' ? value.name.slice(0, 80) : '',
      city: isSlug(value.city) ? value.city : null,
    };
  } catch {
    return null;
  }
}

export function readMyCrossing() {
  return parseMyCrossing(readStorage(MY_CROSSING_KEY));
}

// Same-document listeners (the shell) hear about a change the way other tabs do.
function announce(key, newValue) {
  try {
    window.dispatchEvent(new StorageEvent('storage', { key, newValue }));
  } catch {
    // Older browsers without the StorageEvent constructor: the shell catches up on the next page.
  }
}

export function writeMyCrossing(value) {
  const next = parseMyCrossing(value);
  const current = readStorage(MY_CROSSING_KEY);
  if (!next) {
    if (current == null) return;
    try { globalThis.localStorage.removeItem(MY_CROSSING_KEY); } catch { return; }
    announce(MY_CROSSING_KEY, null);
    return;
  }
  const serialized = JSON.stringify(next);
  if (serialized === current) return;
  if (writeStorage(MY_CROSSING_KEY, serialized)) announce(MY_CROSSING_KEY, serialized);
}

export function readSavedLane() {
  const value = readStorage(SAVED_LANE_KEY);
  return LOCAL_LANES.some((lane) => lane.key === value) ? value : null;
}

export function writeSavedLane(lane) {
  if (!LOCAL_LANES.some((item) => item.key === lane)) return;
  if (readStorage(SAVED_LANE_KEY) === lane) return;
  if (writeStorage(SAVED_LANE_KEY, lane)) announce(SAVED_LANE_KEY, lane);
}

// The first saved port that still exists in the feed becomes "my crossing".
// Returns what was stored (or null), so callers can render from it at once.
export function syncMyCrossing(favorites, crossings, portToSlug, cityIdForSlug = () => null) {
  if (!Array.isArray(crossings) || !crossings.length) return readMyCrossing();
  for (const port of favorites || []) {
    const crossing = crossings.find((row) => String(row.port_number) === port);
    const slug = crossing ? portToSlug?.[crossing.port_number] : null;
    if (!crossing || !isSlug(slug)) continue;
    const value = { port, slug, name: crossing.name || '', city: cityIdForSlug(slug) };
    writeMyCrossing(value);
    return parseMyCrossing(value);
  }
  writeMyCrossing(null);
  return null;
}

export function useMyCrossing() {
  const [state, setState] = useState(() => ({ crossing: readMyCrossing(), lane: readSavedLane() }));
  useEffect(() => {
    const onStorage = (event) => {
      if (event.key !== MY_CROSSING_KEY && event.key !== SAVED_LANE_KEY && event.key !== null) return;
      setState({ crossing: readMyCrossing(), lane: readSavedLane() });
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);
  return state;
}
