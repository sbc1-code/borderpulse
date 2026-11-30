import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { buildArchive, dayRows, dayFile, DATA_FILE, COLUMNS } from './build-wait-archive.mjs';

const env = { ...process.env, GIT_CONFIG_NOSYSTEM: '1',
  GIT_AUTHOR_NAME: 'fixture', GIT_AUTHOR_EMAIL: 'fixture@example.test',
  GIT_COMMITTER_NAME: 'fixture', GIT_COMMITTER_EMAIL: 'fixture@example.test' };
const git = (cwd, ...args) => execFileSync('git', args, { cwd, encoding: 'utf8', env, stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const quiet = () => {};

function snapshot(fetchedAt, wait, updateTime = 'At 10:00 am PST') {
  return {
    fetched_at: fetchedAt,
    crossings: [{
      port_number: '250401', port_status: 'Open', updated_at: `export ${fetchedAt}`,
      lanes: {
        passenger_standard: { status: 'delay', delay_minutes: wait, lanes_open: 5, update_time: updateTime, source_updated_at: `export ${fetchedAt}` },
        pedestrian_standard: { status: 'no delay', delay_minutes: 5, lanes_open: 2, update_time: updateTime, source_updated_at: `export ${fetchedAt}` },
      },
    }],
  };
}

function repo(t) {
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'archive-test-')));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  git(dir, 'init', '--initial-branch=main');
  const commit = (snap, commitTime = snap.fetched_at) => {
    fs.mkdirSync(path.join(dir, path.dirname(DATA_FILE)), { recursive: true });
    fs.writeFileSync(path.join(dir, DATA_FILE), JSON.stringify(snap));
    git(dir, 'add', DATA_FILE);
    execFileSync('git', ['commit', '-q', '-m', 'data'], { cwd: dir, env: { ...env, GIT_COMMITTER_DATE: commitTime, GIT_AUTHOR_DATE: commitTime } });
  };
  return { dir, commit };
}

test('a lane row is written on the first fetch of the day and then only when the report changes', () => {
  const rows = dayRows([
    snapshot('2026-11-28T10:00:00.000Z', 60),
    snapshot('2026-11-28T10:15:00.000Z', 60),
    snapshot('2026-11-28T11:00:00.000Z', 90, 'At 11:00 am PST'),
  ]);
  const standard = rows.filter((r) => r[3] === 'passenger_standard');
  assert.deepEqual(standard.map((r) => r[5]), [60, 90], 'a moving feed export clock alone is not a change');
  assert.equal(rows.filter((r) => r[3] === 'pedestrian_standard').length, 2, 'a new CBP update time is a change');
  assert.equal(rows[0].length, COLUMNS.length);
});

test('builds one file per UTC day, keeps late commits on their fetch day and never rewrites completed days', (t) => {
  const { dir, commit } = repo(t);
  commit(snapshot('2026-11-27T12:00:00.000Z', 40));
  commit(snapshot('2026-11-28T23:59:00.000Z', 70), '2026-11-29T00:04:00Z');
  commit(snapshot('2026-11-29T08:00:00.000Z', 20));
  commit(snapshot('2026-11-30T09:00:00.000Z', 30));
  const now = new Date('2026-11-30T12:00:00Z');
  const first = buildArchive({ root: dir, now, log: quiet });
  assert.deepEqual(first.written.sort(), [dayFile('2026-11-27'), dayFile('2026-11-28'), dayFile('2026-11-29'), dayFile('2026-11-30')]);
  assert.match(fs.readFileSync(path.join(dir, dayFile('2026-11-28')), 'utf8'), /2026-11-28T23:59:00\.000Z,250401,250401,passenger_standard,delay,70/);
  assert.doesNotMatch(fs.readFileSync(path.join(dir, dayFile('2026-11-29')), 'utf8'), /,70,/);

  fs.writeFileSync(path.join(dir, dayFile('2026-11-27')), 'kept\n');
  const second = buildArchive({ root: dir, now, log: quiet });
  assert.equal(fs.readFileSync(path.join(dir, dayFile('2026-11-27')), 'utf8'), 'kept\n', 'completed days are immutable');
  assert.ok(second.written.includes(dayFile('2026-11-30')) && second.written.includes(dayFile('2026-11-29')));
  assert.equal(second.index.totals.days, 4);
  assert.equal(second.index.pending_backfill_days, 0);
});

test('backfill is capped per run and resumes on the next run', (t) => {
  const { dir, commit } = repo(t);
  for (const day of ['20', '21', '22', '23']) commit(snapshot(`2026-11-${day}T12:00:00.000Z`, 10));
  const now = new Date('2026-11-30T12:00:00Z');
  const first = buildArchive({ root: dir, now, backfillPerRun: 2, log: quiet });
  assert.equal(first.index.pending_backfill_days, 2);
  const second = buildArchive({ root: dir, now, backfillPerRun: 2, log: quiet });
  assert.equal(second.index.pending_backfill_days, 0);
  assert.equal(second.index.totals.days, 4);
});

test('the current working-tree snapshot joins today', (t) => {
  const { dir, commit } = repo(t);
  commit(snapshot('2026-11-30T09:00:00.000Z', 30));
  fs.writeFileSync(path.join(dir, DATA_FILE), JSON.stringify(snapshot('2026-11-30T11:00:00.000Z', 55, 'At 11:00 am PST')));
  buildArchive({ root: dir, now: new Date('2026-11-30T12:00:00Z'), includeCurrent: true, log: quiet });
  assert.match(fs.readFileSync(path.join(dir, dayFile('2026-11-30')), 'utf8'), /,55,/);
});

test('refuses a shallow clone and writes nothing', (t) => {
  const { dir, commit } = repo(t);
  commit(snapshot('2026-11-29T09:00:00.000Z', 30));
  commit(snapshot('2026-11-30T09:00:00.000Z', 30));
  const shallow = path.join(path.dirname(dir), `${path.basename(dir)}-shallow`);
  t.after(() => fs.rmSync(shallow, { recursive: true, force: true }));
  git(path.dirname(dir), 'clone', '-q', '--depth', '1', `file://${dir}`, shallow);
  assert.throws(() => buildArchive({ root: shallow, now: new Date('2026-11-30T12:00:00Z'), log: quiet }), /Shallow clone/);
  assert.equal(fs.existsSync(path.join(shallow, 'data/archive')), false);
});
