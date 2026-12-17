// The runner authenticates only to the dedicated BorderPulse endpoint.
import { readFileSync } from 'node:fs';

export const TITLE = '[ops] Check BorderPulse ad navigation';
const BODY = [
  'A browser reported a possible automatic redirect while a network ad was active.',
  'Please check the current Adsterra banner. This warning alone cannot identify the cause. Ads remain enabled.',
  'The browser may have blocked the jump. Repeated warnings are grouped. The monitor closes this issue after a quiet window.',
].join('\n\n');

const endpoint = 'https://borderpulse.com/api/ad-navigation';

export async function readWarnings(token, fetchImpl = fetch, probe = false) {
  async function read(check) {
    const headers = { Authorization: `Bearer ${token}` };
    if (check) headers['X-BorderPulse-Probe'] = check;
    const res = await fetchImpl(endpoint, { headers, redirect: 'error', signal: AbortSignal.timeout(15000) });
    if (!res.ok) throw new Error(`Warning check failed (HTTP ${res.status}).`);
    try { return await res.json(); }
    catch { throw new Error('Invalid warning response.'); }
  }
  if (probe) {
    const { marker } = await read('start');
    if (!Number.isFinite(marker) || (await read('read')).marker !== marker) {
      throw new Error('Temporary cache check failed.');
    }
    console.log(Date.now() - marker >= 5 * 3600000
      ? 'Private delayed six-hour marker passed. No real warning written.'
      : 'Private cache write and read passed.');
  }
  const { latest } = await read();
  if (!Number.isFinite(latest) || latest < 0) throw new Error('Invalid warning status.');
  return latest;
}

export async function runnerToken() {
  const { ACTIONS_ID_TOKEN_REQUEST_URL: url, ACTIONS_ID_TOKEN_REQUEST_TOKEN: bearer } = process.env;
  if (!url || !bearer) throw new Error('Missing GitHub Actions identity.');
  const res = await fetch(`${url}&audience=${encodeURIComponent(endpoint)}`, {
    headers: { Authorization: `Bearer ${bearer}` }, redirect: 'error', signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) throw new Error(`Identity request failed (HTTP ${res.status}).`);
  const { value } = await res.json();
  if (!value) throw new Error('Missing workflow token.');
  return value;
}

const quietMs = 55 * 60_000;

export async function reconcile({ issues, owner, repo, latest, now = Date.now() }) {
  const { data } = await issues.listForRepo({
    owner, repo, state: 'all', creator: 'github-actions[bot]', sort: 'updated',
    direction: 'desc', per_page: 100,
  });
  const matching = data.filter(issue => !issue.pull_request && issue.title === TITLE);
  const open = matching.find(issue => issue.state === 'open');
  if (open) {
    // A stalled poll may leave the last incident open across a later one.
    // Re-notify on the same thread before considering quiet closure.
    if (latest > Date.parse(open.updated_at || open.created_at) + quietMs) {
      await issues.createComment({ owner, repo, issue_number: open.number,
        body: 'Another possible automatic exit was reported. Please recheck the network banner.' });
      return 'owner reminded';
    }
    if (open.assignees && !open.assignees.some(user => user.login === owner)) {
      const { data } = await issues.addAssignees({ owner, repo, issue_number: open.number, assignees: [owner] });
      if (!data.assignees?.some(user => user.login === owner)) throw new Error('Owner assignment failed.');
      return 'owner assigned';
    }
    // A late warning still gets its own notification before it ages out.
    // Keep it visible for at least a quiet period after notification.
    if (!latest || now - Math.max(latest, Date.parse(open.created_at)) >= quietMs) {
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
