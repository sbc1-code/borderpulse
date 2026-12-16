// Read the narrowly filtered, private Vercel results locally on the runner.
// Never put any raw log line, URL, count or request metadata in GitHub.
import { readFileSync } from 'node:fs';

export const TITLE = '[ops] Check BorderPulse ad navigation';
const BODY = [
  'A browser reported a possible automatic redirect while a network ad was active.',
  'Please check the current Adsterra banner. This warning alone cannot identify the cause. Ads remain enabled.',
  'Repeated warnings are grouped here. The monitor closes this issue after a quiet window and opens a new one if the behavior returns.',
].join('\n\n');

export function latestWarning(lines, now = Date.now()) {
  let latest = 0;
  for (const line of lines.split('\n')) {
    if (!line.trim()) continue;
    let entry;
    try { entry = JSON.parse(line); }
    catch { throw new Error('Unexpected log format, check the Vercel CLI.'); }
    if (entry?.requestPath !== '/api/ad-navigation' || entry.requestMethod !== 'POST' ||
        entry.responseStatusCode !== 204 || entry.environment !== 'production') continue;
    if (entry.message?.trim() !== 'BP_AD_NAVIGATION_V1' &&
        !entry.logs?.some(log => log.message?.trim() === 'BP_AD_NAVIGATION_V1')) continue;
    if (!Number.isFinite(entry.timestamp)) throw new Error('Missing log timestamp.');
    if (entry.timestamp >= now - 55 * 60_000) latest = Math.max(latest, entry.timestamp);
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
  const latest = latestWarning(readFileSync(file, 'utf8'));
  const result = await reconcile({ issues: github.rest.issues, ...context.repo, latest });
  console.log('Ad navigation watch:', result);
}
