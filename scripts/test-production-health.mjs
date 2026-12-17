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

// A GitHub API error while filing or closing an alert issue is not a site
// problem. On 2026-12-01 a 502 from the issues API turned a passing health
// check red. Every issue step retries, and one that runs on a passing job
// cannot fail it.
test('issue bookkeeping retries and cannot turn a passing run red', async () => {
  const fs = await import('node:fs');
  const dir = new URL('../.github/workflows/', import.meta.url);
  let seen = 0;
  for (const file of fs.readdirSync(dir).filter(name => name.endsWith('.yml'))) {
    const text = fs.readFileSync(new URL(file, dir), 'utf8');
    const steps = text.split(/\n(?= {6}- )/).filter(step => /uses: actions\/github-script@/.test(step));
    for (const step of steps) {
      seen += 1;
      const name = (step.match(/- name: (.+)/) || [])[1] || file;
      assert.match(step, /\n\s+with:\n\s+retries: 3\n/, `${file} "${name}" retries GitHub API errors`);
      const onlyOnFailure = /\n\s+if: failure\(\)\n/.test(step);
      // For the standalone redirect monitor the issue IS the delivery.
      // A failed notification must not be reported as a successful check.
      if (file === 'ad-navigation.yml' && name === 'Group alerts and assign the repository owner') {
        assert.doesNotMatch(step, /continue-on-error:\s*true/);
        continue;
      }
      if (!onlyOnFailure) assert.match(step, /\n\s+continue-on-error: true\n/, `${file} "${name}" cannot fail a passing run`);
    }
  }
  assert.ok(seen >= 8, `expected the issue steps to be found, saw ${seen}`);
});
