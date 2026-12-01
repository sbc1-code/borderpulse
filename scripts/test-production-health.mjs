import test from 'node:test';
import assert from 'node:assert/strict';
import { isDataOnlyPath, ageProblem, judgePublishRuns, LIMITS } from './check-production-health.mjs';

const now = Date.parse('2026-12-01T10:05:00Z');
const at = minutesAgo => new Date(now - minutesAgo * 60_000).toISOString();
const run = (conclusion, minutesAgo, status = 'completed') => ({
  status, conclusion, created_at: at(minutesAgo), run_started_at: at(minutesAgo), updated_at: at(minutesAgo - 8), html_url: `run-${minutesAgo}`,
});

test('data-only paths mirror the publish workflow paths-ignore', () => {
  for (const file of ['public/data/crossings.json', 'data/archive/2026-11.json', 'public/og/x.png', 'public/sitemap.xml', 'public/rss.xml', 'docs/a.txt', 'drafts/b.mdx', 'CHANGELOG.md']) {
    assert.equal(isDataOnlyPath(file), true, file);
  }
  for (const file of ['src/App.jsx', 'src/content/blog/day-trips-from-el-paso.mdx', 'scripts/prerender.mjs', '.github/workflows/publish-vercel.yml', 'vercel.json']) {
    assert.equal(isDataOnlyPath(file), false, file);
  }
});

test('age limits flag stale, missing and fresh timestamps', () => {
  assert.equal(ageProblem(at(10), LIMITS.liveWaits, 'Waits', now), null);
  assert.match(ageProblem(at(45), LIMITS.liveWaits, 'Waits', now), /45 min old/);
  assert.match(ageProblem(undefined, LIMITS.liveWaits, 'Waits', now), /missing/);
});

test('publish judgment: success passes, failure and stuck runs fail, cancelled is skipped', () => {
  assert.deepEqual(judgePublishRuns([run('success', 60)], now), []);
  assert.deepEqual(judgePublishRuns([run('cancelled', 30), run('success', 60)], now), []);
  assert.match(judgePublishRuns([run('failure', 30), run('success', 600)], now)[0], /ended "failure"/);
  assert.match(judgePublishRuns([run(null, 50, 'in_progress'), run('success', 600)], now)[0], /in_progress/);
  assert.match(judgePublishRuns([run('success', 27 * 60)], now)[0], /Last successful publish/);
});
