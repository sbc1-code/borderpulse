// How old can a CBP lane report be, at the least?
//
// CBP stamps each lane with a clock only ("At 5:00 pm PST"): no date. A
// fetched page therefore cannot say exactly when a report was made. It can
// say when a report is certainly not recent: if the port's own clock reads
// 8:38 pm and the report says 3:00 pm, the report is at least 5 h 38 min old,
// however recently Border Pulse fetched it.
//
// This never prints a date and never shortens CBP's text. It only returns a
// minimum age, and flags a report as "older" when that minimum is 3 hours or
// more. Two things in CBP's feed are known to be loose, so both are read in
// the report's favor:
//
//   1. The zone label is sometimes wrong (Douglas and Naco, on Arizona time,
//      have read "PST"). The clock is tried both as port-local time and as
//      the labelled zone; the report is "older" only if both readings agree.
//   2. A report is sometimes stamped with the coming hour (a "9:00 pm" entry
//      observed at 8:38 pm port time, an hour after the same lane read
//      "7:00 pm"). A clock up to 90 minutes ahead is treated as current, not
//      as yesterday's.
//
// Thresholds come from one measured snapshot (2026-12-01 03:38 UTC, 42
// ports): healthy reports sat 38 or 98 minutes behind the port clock.
export const OLDER_REPORT_MINUTES = 180;
export const AHEAD_TOLERANCE_MINUTES = 90;

const ZONE_OFFSET_HOURS = { PST: -8, PDT: -7, MST: -7, MDT: -6, CST: -6, CDT: -5, EST: -5, EDT: -4 };
const DAY = 24 * 60;

// "At 11:00 pm MST" | "1:00 PM PDT" | "At Noon CST" | "At Midnight" -> { minutes, zone }
export function parseReportClock(updateTime) {
  if (typeof updateTime !== 'string') return null;
  const text = updateTime.trim();
  if (!text) return null;
  const zone = (text.match(/\b([PMCE][SD]T)\b/i)?.[1] || '').toUpperCase() || null;
  if (/\bnoon\b/i.test(text)) return { minutes: 12 * 60, zone };
  if (/\bmidnight\b/i.test(text)) return { minutes: 0, zone };
  const match = text.match(/\b(\d{1,2}):(\d{2})\s*([ap])\.?\s?m\.?/i);
  if (!match) return null;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour < 1 || hour > 12 || minute > 59) return null;
  const pm = match[3].toLowerCase() === 'p';
  return { minutes: (hour % 12 + (pm ? 12 : 0)) * 60 + minute, zone };
}

function minutesInZone(timeZone, date) {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone, hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(date);
  const read = (type) => Number(parts.find((part) => part.type === type)?.value);
  return (read('hour') % 24) * 60 + read('minute');
}

// Minutes the clock sits behind "now", read generously (see point 2 above).
function behind(nowMinutes, clockMinutes) {
  const gap = ((nowMinutes - clockMinutes) % DAY + DAY) % DAY;
  return gap >= DAY - AHEAD_TOLERANCE_MINUTES ? 0 : gap;
}

/**
 * @returns {{ minAgeMinutes: number, older: boolean } | null} null when the
 * clock cannot be read, so callers can tell "unknown" from "recent".
 */
export function reportAge(updateTime, timeZone, now = Date.now()) {
  const clock = parseReportClock(updateTime);
  if (!clock || !timeZone) return null;
  const date = new Date(now);
  if (Number.isNaN(date.getTime())) return null;
  let local;
  try {
    local = behind(minutesInZone(timeZone, date), clock.minutes);
  } catch {
    return null;
  }
  const ages = [local];
  const offset = clock.zone ? ZONE_OFFSET_HOURS[clock.zone] : undefined;
  if (offset !== undefined) {
    const labelled = ((date.getUTCHours() * 60 + date.getUTCMinutes() + offset * 60) % DAY + DAY) % DAY;
    ages.push(behind(labelled, clock.minutes));
  }
  const minAgeMinutes = Math.min(...ages);
  return { minAgeMinutes, older: minAgeMinutes >= OLDER_REPORT_MINUTES };
}

// "at least 5 h" / "al menos 5 h": whole hours, rounded down, never a date.
export function minAgeLabel(minAgeMinutes, language = 'en') {
  const hours = Math.max(1, Math.floor(minAgeMinutes / 60));
  return language === 'es' ? `al menos ${hours} h` : `at least ${hours} h`;
}

export function olderReportNote(updateTime, age, language = 'en') {
  if (!age?.older) return null;
  const clock = String(updateTime || '').replace(/^\s*at\s+/i, '').trim();
  return language === 'es'
    ? `Reporte anterior: el reloj de CBP marca ${clock}, hace ${minAgeLabel(age.minAgeMinutes, 'es')}. La línea puede ser distinta ahora.`
    : `Older report: CBP's clock on it reads ${clock}, ${minAgeLabel(age.minAgeMinutes, 'en')} ago. The line may be different now.`;
}
