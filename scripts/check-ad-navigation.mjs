// Read the narrowly filtered, private Vercel results locally on the runner.
// Never put any raw log line, URL, count or request metadata in GitHub.
import { readFileSync } from 'node:fs';

export const TITLE = '[ops] Check BorderPulse ad navigation';
const BODY = [
  'A browser reported a possible automatic redirect while a network ad was active.',
  'Please check the current Adsterra banner. This warning alone cannot identify the cause. Ads remain enabled.',
  'Repeated warnings are grouped here. The monitor closes this issue after a quiet window and opens a new one if the behavior returns.',
].join('\n\n');

// Use the same request-log read as Vercel CLI 61.1.0. A project credential
// can query the project directly without the CLI's personal account lookup.
export async function readWarnings(token, fetchImpl = fetch, now = Date.now()) {
  const url = new URL('https://vercel.com/api/logs/request-logs');
  url.search = new URLSearchParams({
    projectId: 'prj_ftFsRRgb2QcOKUmhG3If4rWRWI8e',
    ownerId: 'team_nUpE7oimh9LSdodnuGLxZhgr',
    teamId: 'team_nUpE7oimh9LSdodnuGLxZhgr',
    environment: 'production', page: '0', level: 'warning', statusCode: '204',
    search: 'BP_AD_NAVIGATION_V1', startDate: String(now - 55 * 60_000), endDate: String(now),
  });
  const res = await fetchImpl(url, {
    headers: { Authorization: `Bearer ${token}` }, redirect: 'error', signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) throw new Error(`Production log read failed (HTTP ${res.status}).`);
  let result;
  try { result = await res.json(); }
  catch { throw new Error('Expected a Vercel project log response.'); }
  return latestWarning(result?.rows, now);
}

export function latestWarning(rows, now = Date.now()) {
  if (!Array.isArray(rows)) throw new Error('Unexpected log format.');
  let latest = 0;
  for (const entry of rows) {
    if (entry?.requestPath !== '/api/ad-navigation' || entry.requestMethod !== 'POST' ||
        entry.statusCode !== 204 || entry.environment !== 'production') continue;
    if (!entry.logs?.some(log => log.message?.trim() === 'BP_AD_NAVIGATION_V1')) continue;
    const timestamp = new Date(entry.timestamp).getTime();
    if (!Number.isFinite(timestamp)) throw new Error('Missing log timestamp.');
    if (timestamp >= now - 55 * 60_000) latest = Math.max(latest, timestamp);
  }
  return latest;
}

export async function reconcile({ issues, owner, repo, latest }) {
  const { data } = await issues.listForRepo({
    owner, repo, state: 'all', creator: 'github-actions[bot]', sort: 'updated',
    direction: 'desc', per_page: 100,
  });
  const matching = data.filter(issue => !issue.pull_request && issue.title === TITLE);
  const open = matching.find(issue => issue.state === 'open');
  if (open) {
    if (!latest) {
      await issues.update({ owner, repo, issue_number: open.number, state: 'closed' });
      return 'quiet';
    }
    return 'already open';
  }
  if (!latest || matching.some(issue => Date.parse(issue.closed_at) >= latest)) return 'clear';
  const { data: created } = await issues.create({ owner, repo, title: TITLE, body: BODY, assignees: [owner] });
  if (!created.assignees?.some(user => user.login === owner)) throw new Error('Owner assignment failed.');
  return 'owner assigned';
}

export async function check({ github, context, file }) {
  const latest = JSON.parse(readFileSync(file, 'utf8'));
  if (!Number.isFinite(latest)) throw new Error('Invalid warning status.');
  const result = await reconcile({ issues: github.rest.issues, ...context.repo, latest });
  console.log('Ad navigation watch:', result);
}
