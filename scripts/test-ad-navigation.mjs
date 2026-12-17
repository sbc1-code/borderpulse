import assert from 'node:assert/strict';
import test from 'node:test';
import { canGuardAds, watchAdNavigation } from '../src/lib/adNavigation.js';
import { handleNavigation } from '../api/ad-navigation.js';
import { readWarnings, reconcile, TITLE } from './check-ad-navigation.mjs';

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

test('block repeat jumps even if reporting fails, and leave normal navigation alone', () => {
  const { view, go } = fixture();
  assert.equal(canGuardAds(view), false);
  view.NavigateEvent = class { get userInitiated() { return false; } };
  assert.equal(canGuardAds(view), true);
  assert.equal(canGuardAds({ ...view, top: {} }), false);
  let blocked = 0;
  view.fetch = () => { throw new Error('offline'); };
  watchAdNavigation(view);
  const opts = { cancelable: true, preventDefault() { blocked++; } };
  go(undefined, { ...opts, userInitiated: true });
  go('/inside/', opts);
  go('https://borderpulse.com/blog/', opts);
  go(undefined, { ...opts, cancelable: false });
  assert.equal(blocked, 0);
  go(undefined, opts);
  go(undefined, { ...opts, navigationType: 'push' });
  assert.equal(blocked, 2);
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

test('accept a bodyless signal and share only its time with the designated workflow', async () => {
  const store = new Map();
  const cache = {
    async set(key, value, { ttl }) { store.set(key, { value, ttl }); },
    async get(key) { return store.get(key)?.value; },
  };
  async function verify(token, { purpose }) {
    assert.equal(token, 'mock');
    assert.equal(purpose, 'ad-navigation');
  }
  const headers = {
    host: 'borderpulse.com', origin: 'https://borderpulse.com', 'sec-fetch-site': 'same-origin',
    'content-length': '0', 'x-borderpulse-event': 'ad-navigation-v1',
  };
  function send(changes = {}, overrides = {}) {
    const res = {
      setHeader(key, value) { assert.equal(value, 'private, no-store'); },
      status(code) { this.code = code; return this; },
      end() { return this.code; },
      json(data) { return Response.json(data, { status: this.code }); },
    };
    return handleNavigation({ method: 'POST', url: '/api/ad-navigation', headers: { ...headers, ...changes }, ...overrides }, res, cache, verify);
  }
  assert.equal(await send({}, { method: 'GET' }), 401);
  assert.equal(await send({authorization:'Bearer other'}, { method: 'GET' }), 403);
  assert.equal(await send({}, { url: '/api/ad-navigation?data=x' }), 400);
  for (const h of [{ host: 'preview.example' }, { origin: 'https://other.invalid' },
    { 'sec-fetch-site': 'cross-site' }, { 'x-borderpulse-event': 'other' }, { 'content-length': '2' },
    { 'transfer-encoding': 'chunked' }]) assert.equal(await send(h), 400);
  assert.equal(store.size, 0);
  const poll = async (url, options) => {
    assert.equal(url, 'https://borderpulse.com/api/ad-navigation');
    assert.equal(options.redirect, 'error');
    return send({authorization: options.headers.Authorization,
      'x-borderpulse-probe': options.headers['X-BorderPulse-Probe']}, {method: 'GET'});
  };
  assert.equal(await readWarnings('mock', poll), 0);
  assert.equal(await send(), 204);
  assert.equal(store.size, 1);
  const [warning] = store.values();
  assert.equal(warning.ttl, 3300);
  assert.ok(Number.isFinite(warning.value));
  assert.equal(await readWarnings('mock', poll, true), warning.value);
  assert.equal(store.size, 2, 'probe uses a separate cache key');
  warning.value -= 56 * 60000;
  assert.equal(await readWarnings('mock', poll), 0);
  await assert.rejects(readWarnings('mock', async () => new Response('private', { status: 403 })), /HTTP 403/);
  await assert.rejects(readWarnings('mock', async () => Response.json({})), /Invalid warning status/);
  await assert.rejects(readWarnings('mock', async () => Response.json({}), true), /cache check failed/);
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
