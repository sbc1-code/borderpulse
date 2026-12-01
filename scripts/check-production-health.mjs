// Production health check for borderpulse.com. Runs from
// .github/workflows/production-health.yml: nightly after the 08:17 UTC
// publication, after every publication run, and on demand. It only reads.
//
// Checks (each one is independent; one failure does not skip the others):
//   publish   The newest finished "Publish bundled data to Vercel" run failed,
//             a run is stuck past its timeout, or nothing published in 26 h.
//   commit    The live /data/publication.json is missing, older than 26 h, or
//             built from a commit that lacks app code merged to main more than
//             75 minutes ago. Data-only commits are ignored, matching the
//             publish workflow's paths-ignore, because they never deploy.
//   data      Live waits (/api/public/crossings) older than 30 min, the
//             collector feed (/data/latest/crossings.json) older than 90 min,
//             or the bundled USD/MXN rate older than 28 h.
//   pages     A key EN/ES page does not return 200, lands on another URL, or
//             renders the error screen or "part of this page didn't load"
//             instead of real content. Pages load in headless Chrome with
//             every third-party request blocked, so the check does not count
//             as an ad impression or an analytics visit.
//
// Writes health-report.json (read by the workflow's issue step) and a summary.

import fs from 'node:fs';
import { spawnSync } from 'node:child_process';

const SITE = new URL(process.env.HEALTH_SITE || 'https://borderpulse.com');
const REPO = process.env.GITHUB_REPOSITORY || 'sbc1-code/borderpulse';
const TOKEN = process.env.GITHUB_TOKEN || '';
const PUBLISH_WORKFLOW = 'publish-vercel.yml';
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

export const LIMITS = {
  publishStuck: 40 * MINUTE, // job timeout is 20 min; allow queueing behind one run
  publishAge: 26 * HOUR, // daily schedule plus GitHub cron delay
  appLag: 75 * MINUTE, // merge to live, including one queued publication
  liveWaits: 30 * MINUTE, // CDN may serve 5 + 10 min stale
  collector: 90 * MINUTE, // same bound as validate-publish-data.mjs
  fx: 28 * HOUR,
};

export const KEY_PAGES = [
  { path: '/', label: 'Home (EN)' },
  { path: '/es/', label: 'Home (ES)' },
  { path: '/crossing/el-paso-bridge-of-the-americas-bota/', label: 'Bridge page (EN)' },
  { path: '/cruce/el-paso-bridge-of-the-americas-bota/', label: 'Bridge page (ES)' },
  { path: '/blog/medical-trip-to-juarez-from-el-paso/', label: 'Juárez medical hub (EN)' },
  { path: '/blog/viaje-medico-a-juarez-desde-el-paso/', label: 'Juárez medical hub (ES)' },
  { path: '/blog/day-trips-from-el-paso/', label: 'Day-trip guide (EN)' },
  { path: '/blog/paseos-de-un-dia-desde-el-paso/', label: 'Day-trip guide (ES)' },
];

const ERROR_SCREENS = [
  'Something went wrong',
  "Part of this page didn't load",
  'Parte de esta página no cargó',
];

// Mirrors paths-ignore in publish-vercel.yml: changes here never deploy.
export function isDataOnlyPath(file) {
  return file.startsWith('public/data/')
    || file.startsWith('data/archive/')
    || file.startsWith('public/og/')
    || file === 'public/sitemap.xml'
    || file === 'public/rss.xml'
    || file.startsWith('docs/')
    || file.startsWith('drafts/')
    || file.endsWith('.md');
}

export function ageProblem(value, maxAge, label, now = Date.now()) {
  const time = Date.parse(value);
  if (!Number.isFinite(time)) return `${label}: timestamp missing or invalid`;
  const age = now - time;
  if (age > maxAge) return `${label}: ${formatAge(age)} old (limit ${formatAge(maxAge)})`;
  return null;
}

export function formatAge(ms) {
  const minutes = Math.round(ms / MINUTE);
  if (minutes < 120) return `${minutes} min`;
  return `${(ms / HOUR).toFixed(1)} h`;
}

// Picks the run that says whether publishing works. Cancelled runs are skipped:
// the concurrency queue cancels superseded pending runs on purpose.
export function judgePublishRuns(runs, now = Date.now()) {
  const problems = [];
  const stuck = runs.find(run => run.status !== 'completed'
    && now - Date.parse(run.run_started_at || run.created_at) > LIMITS.publishStuck);
  if (stuck) problems.push(`Publish run has been ${stuck.status} for ${formatAge(now - Date.parse(stuck.run_started_at || stuck.created_at))}: ${stuck.html_url}`);
  const finished = runs.filter(run => run.status === 'completed' && !['cancelled', 'skipped'].includes(run.conclusion));
  const latest = finished[0];
  if (!latest) problems.push('No finished publish run found in the recent history');
  else if (latest.conclusion !== 'success') problems.push(`Latest publish run ended "${latest.conclusion}": ${latest.html_url}`);
  const lastSuccess = finished.find(run => run.conclusion === 'success');
  if (!lastSuccess) problems.push('No successful publish run in the recent history');
  else if (now - Date.parse(lastSuccess.updated_at) > LIMITS.publishAge) {
    problems.push(`Last successful publish was ${formatAge(now - Date.parse(lastSuccess.updated_at))} ago: ${lastSuccess.html_url}`);
  }
  return problems;
}

async function withRetry(task, attempts = 3) {
  let lastError;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      return await task();
    } catch (error) {
      lastError = error;
      if (attempt < attempts) await new Promise(resolve => setTimeout(resolve, attempt * 5_000));
    }
  }
  throw lastError;
}

async function github(path) {
  return withRetry(async () => {
    const response = await fetch(`https://api.github.com/repos/${REPO}${path}`, {
      headers: {
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
        ...(TOKEN ? { Authorization: `Bearer ${TOKEN}` } : {}),
      },
      signal: AbortSignal.timeout(20_000),
    });
    if (!response.ok) throw new Error(`GitHub ${path} returned ${response.status}`);
    return response.json();
  });
}

async function siteJson(path) {
  return withRetry(async () => {
    const url = new URL(path, SITE);
    url.searchParams.set('health', String(Date.now()));
    const response = await fetch(url, {
      headers: { 'Cache-Control': 'no-cache', 'User-Agent': 'borderpulse-health-check/1.0' },
      signal: AbortSignal.timeout(20_000),
    });
    if (!response.ok) throw new Error(`${path} returned HTTP ${response.status}`);
    return response.json();
  });
}

async function checkPublish(now) {
  const data = await github(`/actions/workflows/${PUBLISH_WORKFLOW}/runs?branch=main&per_page=30`);
  return judgePublishRuns(data.workflow_runs || [], now);
}

async function checkCommit(now) {
  const problems = [];
  const manifest = await siteJson('/data/publication.json');
  const live = String(manifest.commit_sha || '');
  if (!/^[0-9a-f]{40}$/.test(live)) return ['Live /data/publication.json has no commit_sha'];
  const stale = ageProblem(manifest.prepared_at, LIMITS.publishAge, 'Live publication', now);
  if (stale) problems.push(stale);

  const compare = await github(`/compare/${live}...main`);
  if (compare.status === 'identical') return problems;
  if (compare.status !== 'ahead') {
    problems.push(`Live commit ${live.slice(0, 7)} is not an ancestor of main (compare status "${compare.status}")`);
    return problems;
  }
  const appFiles = (compare.files || []).map(file => file.filename).filter(file => !isDataOnlyPath(file));
  const truncated = (compare.files || []).length >= 300 || compare.total_commits > (compare.commits || []).length;
  if (!appFiles.length && !truncated) return problems;

  // Oldest app-changing commit on main that live lacks; data refreshes skipped.
  let oldest = null;
  let inspected = 0;
  for (const commit of compare.commits || []) {
    if (/^chore\(data\)/.test(commit.commit.message)) continue;
    if (inspected >= 40) break;
    inspected += 1;
    const detail = await github(`/commits/${commit.sha}`);
    if ((detail.files || []).some(file => !isDataOnlyPath(file.filename))) {
      oldest = commit;
      break;
    }
  }
  if (!oldest) {
    if (truncated) problems.push(`Live commit ${live.slice(0, 7)} is ${compare.total_commits} commits behind main; too many to inspect`);
    return problems;
  }
  const age = now - Date.parse(oldest.commit.committer.date);
  if (age > LIMITS.appLag) {
    const title = oldest.commit.message.split('\n')[0];
    problems.push(`Live site is missing "${title}" (${oldest.sha.slice(0, 7)}), on main for ${formatAge(age)}; live serves ${live.slice(0, 7)}`);
  }
  return problems;
}

async function checkData(now) {
  const problems = [];
  const read = async (path, check) => {
    try {
      const body = await siteJson(path);
      const problem = check(body);
      if (problem) problems.push(problem);
    } catch (error) {
      problems.push(`${path}: ${error.message}`);
    }
  };
  const crossings = (label, maxAge) => body => {
    if (!Array.isArray(body.crossings) || body.crossings.length < 35) return `${label}: fewer than 35 crossings`;
    return ageProblem(body.fetched_at, maxAge, label, now);
  };
  await read('/api/public/crossings', crossings('Live waits (/api/public/crossings)', LIMITS.liveWaits));
  await read('/data/latest/crossings.json', crossings('Collector feed (/data/latest/crossings.json)', LIMITS.collector));
  await read('/data/exchange-rate.json', body => {
    if (!(Number.isFinite(body.rate) && body.rate > 0)) return 'Exchange rate: no valid USD/MXN rate';
    return ageProblem(body.fetched_at, LIMITS.fx, 'Exchange rate (/data/exchange-rate.json)', now);
  });
  return problems;
}

function findChrome() {
  if (process.env.CHROME_BIN && fs.existsSync(process.env.CHROME_BIN)) return process.env.CHROME_BIN;
  for (const command of ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser']) {
    const found = spawnSync('which', [command], { encoding: 'utf8' });
    if (found.status === 0 && found.stdout.trim()) return found.stdout.trim();
  }
  throw new Error('Chrome was not found; set CHROME_BIN');
}

async function checkPage(context, { path, label }) {
  const page = await context.newPage();
  const scriptErrors = [];
  page.on('pageerror', error => scriptErrors.push(error.message));
  try {
    const response = await page.goto(new URL(path, SITE).href, { waitUntil: 'domcontentloaded', timeout: 45_000 });
    if (!response) return `${label} ${path}: no response`;
    if (response.status() !== 200) return `${label} ${path}: HTTP ${response.status()}`;
    await page.locator('#root h1').first().waitFor({ timeout: 30_000 }).catch(() => {});
    await page.waitForTimeout(2_500); // let lazy chunks mount or fail
    const finalPath = new URL(page.url()).pathname;
    if (finalPath.replace(/\/?$/, '/') !== path) return `${label} ${path}: redirected to ${finalPath}`;
    const text = await page.locator('body').innerText();
    const screen = ERROR_SCREENS.find(phrase => text.includes(phrase));
    if (screen) return `${label} ${path}: shows "${screen}"${scriptErrors.length ? ` (${scriptErrors[0].slice(0, 160)})` : ''}`;
    const heading = (await page.locator('h1').first().innerText().catch(() => '')).trim();
    if (!heading) return `${label} ${path}: no page heading rendered`;
    if (text.trim().length < 600) return `${label} ${path}: only ${text.trim().length} characters of text rendered`;
    return null;
  } catch (error) {
    return `${label} ${path}: ${error.message.split('\n')[0]}`;
  } finally {
    await page.close();
  }
}

async function checkPages() {
  const { chromium } = await import('playwright-core');
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--no-sandbox'] });
  try {
    const context = await browser.newContext({ userAgent: 'Mozilla/5.0 (borderpulse-health-check/1.0) Chrome' });
    // Only borderpulse.com loads: no ads, analytics or other third parties.
    await context.route(url => url.hostname !== SITE.hostname && url.hostname !== `www.${SITE.hostname}`, route => route.abort());
    const problems = [];
    for (const target of KEY_PAGES) {
      let problem = await checkPage(context, target);
      if (problem) problem = await checkPage(context, target); // one retry for a transient blip
      if (problem) problems.push(problem);
    }
    return problems;
  } finally {
    await browser.close();
  }
}

async function main() {
  const now = Date.now();
  const checks = [
    ['publish', 'Publish workflow', checkPublish],
    ['commit', 'Live site matches main', checkCommit],
    ['data', 'Data freshness', checkData],
    ['pages', 'Key pages render', checkPages],
  ];
  const results = [];
  for (const [id, name, run] of checks) {
    let problems;
    try {
      problems = await run(now);
    } catch (error) {
      problems = [`Check could not run: ${error.message}`];
    }
    results.push({ id, name, ok: problems.length === 0, problems });
    console.log(`${problems.length ? 'FAIL' : 'ok  '} ${name}`);
    for (const problem of problems) console.log(`     - ${problem}`);
  }
  const report = { site: SITE.origin, checked_at: new Date(now).toISOString(), ok: results.every(r => r.ok), results };
  fs.writeFileSync('health-report.json', JSON.stringify(report, null, 2) + '\n');
  if (process.env.GITHUB_STEP_SUMMARY) {
    const lines = [`### Production health: ${report.ok ? 'all checks passed' : 'failing'}`, ''];
    for (const r of results) {
      lines.push(`- ${r.ok ? '✅' : '❌'} ${r.name}`);
      for (const problem of r.problems) lines.push(`  - ${problem}`);
    }
    fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, lines.join('\n') + '\n');
  }
  if (!report.ok) process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) {
  await main();
}
