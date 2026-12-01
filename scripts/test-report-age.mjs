import test from 'node:test';
import assert from 'node:assert/strict';
import { parseReportClock, reportAge, minAgeLabel, olderReportNote, OLDER_REPORT_MINUTES, AHEAD_TOLERANCE_MINUTES } from '../src/lib/reportAge.js';

// 2026-12-01 03:38 UTC: 7:38 pm in Los Angeles, 8:38 pm in Phoenix and Denver, 9:38 pm in Chicago.
const NOW = Date.parse('2026-12-01T03:38:00Z');

test('reads the clock shapes CBP and the fixtures use', () => {
  assert.deepEqual(parseReportClock('At 11:00 pm MST'), { minutes: 23 * 60, zone: 'MST' });
  assert.deepEqual(parseReportClock('At 9:05 am CST'), { minutes: 9 * 60 + 5, zone: 'CST' });
  assert.deepEqual(parseReportClock('1:00 PM PDT'), { minutes: 13 * 60, zone: 'PDT' });
  assert.deepEqual(parseReportClock('At 12:05 am MDT'), { minutes: 5, zone: 'MDT' });
  assert.deepEqual(parseReportClock('At 12:00 pm PST'), { minutes: 12 * 60, zone: 'PST' });
  assert.deepEqual(parseReportClock('At Noon CST'), { minutes: 12 * 60, zone: 'CST' });
  assert.deepEqual(parseReportClock('At Midnight'), { minutes: 0, zone: null });
});

test('unreadable clocks are unknown, never "recent" and never "older"', () => {
  for (const value of [null, undefined, '', '   ', 'Update Pending', 'At 25:00 pm PST', 'At 7:75 pm PST', 42]) {
    assert.equal(parseReportClock(value), null, String(value));
    assert.equal(reportAge(value, 'America/Chicago', NOW), null, String(value));
  }
  assert.equal(reportAge('At 7:00 pm PST', '', NOW), null, 'no time zone');
  assert.equal(reportAge('At 7:00 pm PST', 'America/Los_Angeles', Number.NaN), null, 'no clock');
  assert.equal(reportAge('At 7:00 pm PST', 'Not/AZone', NOW), null, 'invalid time zone');
});

test('a report from the last hour or two is current', () => {
  assert.deepEqual(reportAge('At 7:00 pm PST', 'America/Los_Angeles', NOW), { minAgeMinutes: 38, older: false });
  assert.deepEqual(reportAge('At 6:00 pm PST', 'America/Los_Angeles', NOW), { minAgeMinutes: 98, older: false });
  assert.deepEqual(reportAge('At 9:00 pm CST', 'America/Chicago', NOW), { minAgeMinutes: 38, older: false });
});

test('a clock hours behind the port clock is an older report', () => {
  // Measured cases from the 2026-12-01 03:38 UTC snapshot.
  assert.deepEqual(reportAge('At 3:00 pm CST', 'America/Chicago', NOW), { minAgeMinutes: 398, older: true }); // Progreso
  assert.deepEqual(reportAge('At 5:00 pm MST', 'America/Phoenix', NOW), { minAgeMinutes: 218, older: true }); // Morley Gate
  const boundary = Date.parse('2026-12-01T06:00:00Z'); // 10:00 pm in Los Angeles
  assert.equal(reportAge('At 7:00 pm PST', 'America/Los_Angeles', boundary).older, true, `${OLDER_REPORT_MINUTES} minutes is older`);
  assert.equal(reportAge('At 7:01 pm PST', 'America/Los_Angeles', boundary).older, false, 'one minute less is not');
});

test('a clock far ahead of the port clock can only be a previous day', () => {
  // San Luis I read "11:00 pm MST" at 8:38 pm local: yesterday's report at the newest.
  assert.deepEqual(reportAge('At 11:00 pm MST', 'America/Phoenix', NOW), { minAgeMinutes: 1298, older: true });
});

test('a clock slightly ahead is read as current, not as yesterday', () => {
  // Bridge of the Americas read "9:00 pm MST" at 8:38 pm local, an hour after reading 7:00 pm.
  assert.deepEqual(reportAge('At 9:00 pm MST', 'America/Denver', NOW), { minAgeMinutes: 0, older: false });
  const justInside = reportAge('At 10:08 pm MST', 'America/Denver', NOW);
  assert.deepEqual(justInside, { minAgeMinutes: 0, older: false }, `${AHEAD_TOLERANCE_MINUTES} minutes ahead is still current`);
  assert.equal(reportAge('At 10:09 pm MST', 'America/Denver', NOW).older, true, 'beyond the tolerance it is a previous day');
});

test('a wrong zone label never makes a fresh report look old', () => {
  // Douglas and Naco are on Arizona time; CBP labelled these "PST".
  // Read as port-local time it is 38 minutes old; read as labelled it is 22
  // minutes ahead. Either way it is current, and the smaller reading stands.
  assert.deepEqual(reportAge('At 8:00 pm PST', 'America/Phoenix', NOW), { minAgeMinutes: 0, older: false });
  // The reverse: the port mapping is an hour off but the label is right (Fort Hancock is on Mountain time).
  assert.equal(reportAge('At 8:00 pm MST', 'America/Chicago', NOW).older, false);
  // Old under both readings stays old, with the smaller of the two as the minimum.
  assert.deepEqual(reportAge('At 5:00 pm MST', 'America/Chicago', NOW), { minAgeMinutes: 218, older: true });
});

test('midnight rollover', () => {
  const justAfterMidnight = Date.parse('2026-12-01T08:10:00Z'); // 12:10 am in Los Angeles
  assert.deepEqual(reportAge('At 11:00 pm PST', 'America/Los_Angeles', justAfterMidnight), { minAgeMinutes: 70, older: false });
  assert.equal(reportAge('At 8:00 pm PST', 'America/Los_Angeles', justAfterMidnight).older, true);
});

test('wording states a minimum, in whole hours, and keeps CBP\'s own clock text', () => {
  assert.equal(minAgeLabel(218, 'en'), 'at least 3 h');
  assert.equal(minAgeLabel(1298, 'es'), 'al menos 21 h');
  const age = reportAge('At 11:00 pm MST', 'America/Phoenix', NOW);
  assert.equal(olderReportNote('At 11:00 pm MST', age, 'en'), "Older report: CBP's clock on it reads 11:00 pm MST, at least 21 h ago. The line may be different now.");
  assert.equal(olderReportNote('At 11:00 pm MST', age, 'es'), 'Reporte anterior: el reloj de CBP marca 11:00 pm MST, hace al menos 21 h. La línea puede ser distinta ahora.');
  assert.equal(olderReportNote('At 7:00 pm PST', reportAge('At 7:00 pm PST', 'America/Los_Angeles', NOW), 'en'), null);
  assert.equal(olderReportNote('nonsense', null, 'en'), null);
});
