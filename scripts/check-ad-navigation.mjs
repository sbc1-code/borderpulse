// The runner authenticates only to the dedicated BorderPulse endpoint.
import { readFileSync } from 'node:fs';

export const TITLE = '[ops] Check BorderPulse ad navigation';
const BODY = [
  'A browser reported a possible automatic redirect while a network ad was active.',
  'Please check the current Adsterra banner. This warning alone cannot identify the cause. Ads remain enabled.',
  'Repeated warnings are grouped here. The monitor closes this issue after a quiet window and opens a new one if the behavior returns.',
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
    console.log('Private cache write and read passed.');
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
