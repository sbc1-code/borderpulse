import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { embedPath } from '../src/lib/embedWidget.js';

// The response headers Vercel adds to every reply are declared in vercel.json.
// These checks keep two promises: the wait-time widget stays embeddable on
// other sites, and every other page refuses to be framed by another site.

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const raw = fs.readFileSync(path.join(root, 'vercel.json'), 'utf8');
const config = JSON.parse(raw);

// Vercel compiles each `source` with path-to-regexp. A source made of a leading
// slash and one regex group compiles to the same expression as anchoring it,
// so only that shape is accepted here. Anything else (named segments such as
// `/:path*`) needs this matcher updated before the test can vouch for it.
function matcher(source) {
  assert.match(source, /^\/\(.*\)$/, `unsupported header source for this test: ${source}`);
  assert.doesNotMatch(source, /:[A-Za-z]/, `named segments are not modelled by this test: ${source}`);
  return new RegExp(`^${source}$`);
}

// Rules written for this policy. Other features may add their own narrower
// header rules; those are left alone unless they repeat one of these keys.
const SECURITY_KEYS = new Set([
  'x-content-type-options', 'referrer-policy', 'permissions-policy',
  'content-security-policy', 'content-security-policy-report-only', 'x-frame-options',
]);
const securityRules = config.headers.filter((rule) => rule.headers.some((h) => SECURITY_KEYS.has(h.key.toLowerCase())));

function headersFor(pathname) {
  const found = new Map();
  for (const rule of securityRules) {
    if (!matcher(rule.source).test(pathname)) continue;
    for (const { key, value } of rule.headers) {
      const name = key.toLowerCase();
      // Vercel's result when two rules set one header is not something to lean on.
      assert.equal(found.has(name), false, `${pathname}: "${key}" is set by more than one rule`);
      found.set(name, value);
    }
  }
  return found;
}

const EMBEDS = [
  embedPath({ kind: 'crossing', id: 'san-ysidro' }),
  embedPath({ kind: 'crossing', id: 'otay-mesa', theme: 'dark', lang: 'es' }),
  embedPath({ kind: 'city', id: 'tijuana' }),
  '/embed/san-ysidro/',
  '/embed/city/juarez/',
].map((p) => p.split('?')[0]); // Vercel matches the path, not the query string.

const PAGES = [
  '/', '/es', '/index.html', '/crossing/san-ysidro/', '/cruce/san-ysidro', '/city/tijuana/',
  '/widget/', '/es/widget/', '/snapshot/', '/s/san-ysidro', '/api/share', '/blog/', '/privacy',
  '/embed', '/embedded', '/assets/index.js', '/data/crossings.json', '/sw.js',
];

// JSON.parse keeps the last of two keys with the same name without complaint,
// so the top-level keys are read from the text itself, whatever its spacing.
function topLevelKeys(text) {
  const keys = [];
  const colon = /\s*:/y;
  let depth = 0;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (ch === '"') {
      let end = i + 1;
      while (text[end] !== '"') end += text[end] === '\\' ? 2 : 1;
      colon.lastIndex = end + 1;
      if (depth === 1 && colon.test(text)) keys.push(JSON.parse(text.slice(i, end + 1)));
      i = end;
    } else if (ch === '{' || ch === '[') depth += 1;
    else if (ch === '}' || ch === ']') depth -= 1;
  }
  return keys;
}

test('vercel.json sets each top-level key once, so a merge cannot silently drop a headers block', () => {
  assert.deepEqual(topLevelKeys('{"a":1,"b":{"a":"x: {"},\n  "a" : [3]}'), ['a', 'b', 'a']);
  const keys = topLevelKeys(raw);
  assert.deepEqual(keys.filter((key, i) => keys.indexOf(key) !== i), [], 'a top-level key appears twice');
  assert.ok(Array.isArray(config.headers) && config.headers.length > 0);
});

test('every response carries the baseline headers', () => {
  for (const pathname of [...EMBEDS, ...PAGES]) {
    const h = headersFor(pathname);
    assert.equal(h.get('x-content-type-options'), 'nosniff', pathname);
    assert.equal(h.get('referrer-policy'), 'strict-origin-when-cross-origin', pathname);
    assert.ok(h.get('permissions-policy'), pathname);
    assert.ok(h.get('content-security-policy-report-only'), pathname);
  }
});

test('widget pages stay embeddable on other sites', () => {
  for (const pathname of EMBEDS) {
    assert.match(pathname, /^\/embed\//, `embedPath changed shape: ${pathname}`);
    const h = headersFor(pathname);
    assert.equal(h.has('x-frame-options'), false, pathname);
    assert.doesNotMatch(h.get('content-security-policy') || '', /frame-ancestors/, pathname);
    assert.doesNotMatch(h.get('content-security-policy-report-only'), /frame-ancestors/, pathname);
  }
});

test('every other page can only be framed by this site', () => {
  for (const pathname of PAGES) {
    const h = headersFor(pathname);
    assert.equal(h.get('content-security-policy'), "frame-ancestors 'self'", pathname);
    assert.equal(h.get('x-frame-options'), 'SAMEORIGIN', pathname);
  }
});

test('the script and connection policy only reports; nothing but framing is enforced', () => {
  for (const pathname of [...EMBEDS, ...PAGES]) {
    const enforced = headersFor(pathname).get('content-security-policy');
    if (enforced) assert.equal(enforced, "frame-ancestors 'self'", pathname);
  }
  const reported = headersFor('/').get('content-security-policy-report-only');
  for (const directive of ["default-src 'self'", "object-src 'none'", "base-uri 'self'"]) {
    assert.ok(reported.includes(directive), directive);
  }
  // Ignored in a report-only policy; browsers log a warning for each.
  assert.doesNotMatch(reported, /upgrade-insecure-requests|frame-ancestors|sandbox/);
});

test('the permissions policy keeps what the site and its camera embeds use', () => {
  const policy = headersFor('/').get('permissions-policy');
  // "Nearest crossing" on the home page asks for the visitor's location.
  assert.match(policy, /geolocation=\(self\)/);
  // Camera players need these in their own frames, so they are not restricted here.
  assert.doesNotMatch(policy, /autoplay|fullscreen|encrypted-media|picture-in-picture/);
  for (const feature of ['camera', 'microphone', 'display-capture', 'payment', 'usb', 'serial', 'hid', 'bluetooth', 'midi']) {
    assert.match(policy, new RegExp(`(^|, )${feature}=\\(\\)`), feature);
  }
});

// The service worker's offline fallback, run against stubbed browser APIs.
// The saved /index.html holds the headers every non-widget page is sent, so it
// has to lose the framing ones before it stands in for an embedded widget.
function serviceWorker({ online, shellHeaders = Object.fromEntries(headersFor('/index.html')) }) {
  const handlers = {};
  const shell = new Response('shell', { status: 200, headers: { 'content-type': 'text/html; charset=utf-8', ...shellHeaders } });
  const store = new Map([['/index.html', shell]]);
  const keyOf = (req) => {
    if (typeof req === 'string') return req;
    const u = new URL(req.url);
    return u.pathname + u.search;
  };
  vm.runInNewContext(fs.readFileSync(path.join(root, 'public/sw.js'), 'utf8'), {
    self: { addEventListener: (name, handler) => { handlers[name] = handler; } },
    location: { origin: 'https://borderpulse.com' },
    URL,
    Headers,
    Response,
    caches: {
      // Like the real Cache API, each match hands back a fresh, unread response.
      match: (req) => Promise.resolve(store.get(keyOf(req))?.clone()),
      open: () => Promise.resolve({ put: (req, res) => { store.set(keyOf(req), res); return Promise.resolve(); } }),
    },
    fetch: () => (online ? Promise.resolve(new Response('fresh', { status: 200 })) : Promise.reject(new TypeError('offline'))),
  });
  return {
    store,
    // Resolves to the response the worker answers a page load with.
    open(pathname) {
      let reply;
      handlers.fetch({ request: { url: `https://borderpulse.com${pathname}`, mode: 'navigate' }, respondWith: (p) => { reply = p; } });
      return reply;
    },
  };
}

test('offline, an embedded widget falls back to the home shell without the framing headers', async () => {
  for (const pathname of EMBEDS) {
    const reply = await serviceWorker({ online: false }).open(`${pathname}?theme=dark&lang=es`);
    assert.equal(await reply.text(), 'shell', pathname);
    assert.equal(reply.status, 200, pathname);
    assert.equal(reply.headers.has('x-frame-options'), false, pathname);
    assert.equal(reply.headers.has('content-security-policy'), false, pathname);
    // The rest of what the shell was saved with is kept.
    assert.equal(reply.headers.get('x-content-type-options'), 'nosniff', pathname);
    assert.ok(reply.headers.get('content-security-policy-report-only'), pathname);
    assert.match(reply.headers.get('content-type'), /^text\/html/, pathname);
  }
});

test('offline, every other page falls back to the home shell with its framing headers', async () => {
  // The worker answers /data/*.json with its data strategy before it looks at
  // page loads, so those paths do not reach this fallback.
  for (const pathname of PAGES.filter((p) => !p.startsWith('/data/'))) {
    const reply = await serviceWorker({ online: false }).open(pathname);
    assert.equal(await reply.text(), 'shell', pathname);
    assert.equal(reply.headers.get('x-frame-options'), 'SAMEORIGIN', pathname);
    assert.equal(reply.headers.get('content-security-policy'), "frame-ancestors 'self'", pathname);
  }
});

test('offline, a widget fallback keeps every policy directive except frame-ancestors', async () => {
  const sw = serviceWorker({
    online: false,
    shellHeaders: {
      'x-frame-options': 'DENY',
      'content-security-policy': "default-src 'self'; frame-ancestors 'self'; object-src 'none', FRAME-ANCESTORS 'none', script-src 'self'",
    },
  });
  const reply = await sw.open('/embed/san-ysidro');
  assert.equal(reply.headers.has('x-frame-options'), false);
  assert.equal(reply.headers.get('content-security-policy'), "default-src 'self'; object-src 'none', script-src 'self'");
});

test('offline with no saved shell, the worker has nothing to answer with, widget or not', async () => {
  for (const pathname of ['/embed/san-ysidro', '/crossing/san-ysidro/']) {
    const sw = serviceWorker({ online: false });
    sw.store.delete('/index.html');
    assert.equal(await sw.open(pathname), undefined, pathname);
  }
});

test('online, the network answer is passed through as it came and saved', async () => {
  const sw = serviceWorker({ online: true });
  const reply = await sw.open('/embed/san-ysidro');
  assert.equal(await reply.text(), 'fresh');
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(await sw.store.get('/embed/san-ysidro').text(), 'fresh');
});
