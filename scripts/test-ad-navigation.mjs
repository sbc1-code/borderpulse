import assert from 'node:assert/strict';
import test from 'node:test';
import { watchAdNavigation } from '../src/lib/adNavigation.js';
import handler from '../api/ad-navigation.js';
import { readWarnings, latestWarning, reconcile, TITLE } from './check-ad-navigation.mjs';

function fixture() {
  const reports = [];
  const handlers = new Set();
  const view = {
    location: new URL('https://borderpulse.com/?private=123'),
    navigation: {
      addEventListener(name, fn) { handlers.add(fn); },
      removeEventListener(name, fn) { handlers.delete(fn); },
    },
    async fetch(...args) { reports.push(args); },
  };
  view.top = view;
  function go(url = 'https://outside.invalid/?private=abc', overrides = {}) {
    handlers.forEach(fn => fn({
      isTrusted: true, userInitiated: false, navigationType: 'replace',
      destination: { url }, ...overrides,
    }));
  }
  return { view, reports, go };
}

test('ad watch ignores normal exits, internal navigation, history, downloads and fake events', () => {
  const { view, reports, go } = fixture();
  const cleanup = watchAdNavigation(view);
  for (const url of ['https://borderpulse.com/about/', 'https://www.borderpulse.com/', 'mailto:test@example.org', 'invalid']) go(url);
  for (const opts of [{ userInitiated: true }, { isTrusted: false }, { formData: {} },
    { downloadRequest: '' }, { navigationType: 'traverse' }, { navigationType: 'reload' }]) go(undefined, opts);
  cleanup();
  go();
  assert.deepEqual(reports, []);
  assert.doesNotThrow(() => watchAdNavigation({})());
  assert.doesNotThrow(() => watchAdNavigation({ ...view, top: {} })());
  go();
  assert.deepEqual(reports, []);
});

test('one bodyless warning for an automatic offsite exit, even during early script loading', () => {
  for (const navigationType of ['push', 'replace']) {
    const { view, reports, go } = fixture();
    const cleanup = watchAdNavigation(view);
    go(undefined, { navigationType });
    go();
    cleanup();
    assert.deepEqual(reports, [['/api/ad-navigation', {
      method: 'POST', mode: 'same-origin', credentials: 'omit', referrerPolicy: 'origin',
      keepalive: true, redirect: 'error', headers: { 'X-BorderPulse-Event': 'ad-navigation-v1' },
    }]]);
  }
});

test('production endpoint only logs a constant and rejects unrelated requests', t => {
  const logged = t.mock.method(console, 'warn', () => {});
  const headers = {
    host: 'borderpulse.com', origin: 'https://borderpulse.com', 'sec-fetch-site': 'same-origin',
    'content-length': '0', 'x-borderpulse-event': 'ad-navigation-v1',
  };
  function send(changes = {}, overrides = {}) {
    const res = {
      setHeader() {}, status(code) { this.code = code; return this; }, end() { return this.code; },
    };
    return handler({ method: 'POST', url: '/api/ad-navigation', headers: { ...headers, ...changes }, ...overrides }, res);
  }
  assert.equal(send({}, { method: 'GET' }), 400);
  assert.equal(send({}, { url: '/api/ad-navigation?data=x' }), 400);
  for (const h of [{ host: 'preview.example' }, { origin: 'https://other.invalid' },
    { 'sec-fetch-site': 'cross-site' }, { 'x-borderpulse-event': 'other' }, { 'content-length': '2' },
    { 'transfer-encoding': 'chunked' }]) assert.equal(send(h), 400);
  assert.equal(send(), 204);
  assert.deepEqual(logged.mock.calls.map(call => call.arguments), [['BP_AD_NAVIGATION_V1']]);
});

test('only recent accepted production signals count, and broken input fails privately', async () => {
  const now = Date.now();
  const good = { requestPath: '/api/ad-navigation', requestMethod: 'POST', statusCode: 204,
    timestamp: new Date(now).toISOString(), environment: 'production', logs: [{ message: 'BP_AD_NAVIGATION_V1' }] };
  assert.equal(await readWarnings('fixture', async (url, options) => {
    assert.equal(url.origin, 'https://vercel.com');
    assert.equal(url.searchParams.get('environment'), 'production');
    assert.equal(url.searchParams.get('search'), 'BP_AD_NAVIGATION_V1');
    assert.equal(options.redirect, 'error');
    return Response.json({ rows: [good] });
  }, now), now);
  for (const change of [{ requestPath: '/api/alerts' }, { requestMethod: 'GET' },
    { statusCode: 400 }, { environment: 'preview' }, { logs: [{ message: 'unrelated' }] },
    { timestamp: now - 56 * 60_000 }]) assert.equal(latestWarning([{ ...good, ...change }], now), 0);
  assert.throws(() => latestWarning('private details'), /^Error: Unexpected log format\.$/);
  await assert.rejects(readWarnings('fixture', async () => new Response('private', {status: 403})), /HTTP 403/);
});

test('owner gets a single generic issue, then the alert re-arms after a quiet window', async () => {
  const created = [], closed = [];
  const issues = {
    async listForRepo() { return { data: created }; },
    async create(item) {
      const issue = { ...item, state: 'open', number: created.length + 1, assignees: item.assignees.map(login => ({ login })) };
      created.unshift(issue);
      return { data: issue };
    },
    async update(item) {
      const issue = created.find(i => i.number === item.issue_number);
      Object.assign(issue, { state: item.state, closed_at: new Date().toISOString() });
      closed.push(item.issue_number);
    },
  };
  const run = latest => reconcile({ issues, latest, owner: 'owner', repo: 'borderpulse' });
  const ts = Date.now() - 1000;
  assert.equal(await run(0), 'clear');
  assert.equal(await run(ts), 'owner assigned');
  assert.equal(await run(ts), 'already open');
  assert.equal(created.length, 1);
  assert.equal(created[0].title, TITLE);
  assert.deepEqual(created[0].assignees, [{ login: 'owner' }]);
  assert.doesNotMatch(created[0].body, /https?:|BP_AD_NAVIGATION|\.invalid|[0-9]/);
  assert.equal(await run(0), 'quiet');
  assert.deepEqual(closed, [1]);
  assert.equal(await run(ts), 'clear');
  assert.equal(await run(ts + 5000), 'owner assigned');
  assert.equal(created.length, 2);
});
