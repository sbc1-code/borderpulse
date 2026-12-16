import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {
  alertEvents, alertMessage, cleanServerAlerts, cleanTabWatches, crossedThresholds, crossingPath, isValidEmail, laneWaitMinutes,
} from '../src/lib/waitAlerts.js';
import { encryptPayload, generateVapidKeys, vapidAuthorization, validPushSubscription } from './lib/alerts/webpush.mjs';
import { DISPATCH_AUDIENCE, verifyGithubToken } from './lib/alerts/github-oidc.mjs';
import {
  ALERT_COOLDOWN_MS, MAX_CONFIRMATIONS_PER_DAY, alertConfig, cleanup, confirm, dispatch, makeToken, readToken, recordPath, subscribe, unsubscribe, validateEvents,
} from './lib/alerts/service.mjs';
import { memoryStore } from './lib/alerts/blob-store.mjs';
import { describeEvents, snapshotsComparable } from './alert-events.mjs';

const lanes = (std, ped) => ({
  passenger_standard: { status: 'delay', delay_minutes: std },
  passenger_ready: { status: 'N/A', delay_minutes: null },
  passenger_sentri: { status: 'Update Pending', delay_minutes: 5 },
  pedestrian_standard: { status: 'delay', delay_minutes: ped },
});
const payload = (std, ped) => ({ crossings: [{ port_number: '240201', name: 'El Paso - Bridge of the Americas (BOTA)', lanes: lanes(std, ped) }] });

test('lane minutes only come from a reporting lane', () => {
  const c = { lanes: lanes(25, 0) };
  assert.equal(laneWaitMinutes(c, 'passenger_standard'), 25);
  assert.equal(laneWaitMinutes(c, 'pedestrian_standard'), 0);
  assert.equal(laneWaitMinutes(c, 'passenger_ready'), null);
  assert.equal(laneWaitMinutes(c, 'passenger_sentri'), null, 'update pending is not a reading');
});

test('a drop fires every level it passes, and nothing else does', () => {
  assert.deepEqual(crossedThresholds(50, 12), [15, 20, 30, 45]);
  assert.deepEqual(crossedThresholds(20, 15), [15], 'already at 20 does not re-fire 20');
  assert.deepEqual(crossedThresholds(15, 40), []);
  assert.deepEqual(crossedThresholds(null, 5), [], 'a lane that starts reporting is not a drop');
  const events = alertEvents(payload(50, 25), payload(12, 30));
  assert.deepEqual(events, [{ port: '240201', lane: 'passenger_standard', from: 50, to: 12, thresholds: [15, 20, 30, 45] }]);
});

test('collector adds slug and names, from public data', () => {
  const [e] = describeEvents(payload(50, 25), payload(12, 30));
  assert.equal(e.slug, 'el-paso-bridge-of-the-americas-bota');
  assert.equal(typeof e.name.en, 'string');
  assert.equal(validateEvents([e]).length, 1);
  assert.equal(validateEvents([{ ...e, slug: '<script>' }]).length, 0);
});

test('only close-together readings can produce a drop', () => {
  const t = Date.parse('2026-12-01T18:00:00Z');
  const at = (ms) => ({ fetched_at: new Date(ms).toISOString() });
  assert.equal(snapshotsComparable(at(t - 15 * 60_000), at(t)), true);
  assert.equal(snapshotsComparable(at(t - 3 * 3600_000), at(t)), false, 'recovery after a gap is not a drop');
  assert.equal(snapshotsComparable({}, at(t)), false);
  assert.equal(snapshotsComparable(at(t), at(t)), false);
});

test('saved browser state is cleaned', () => {
  const now = Date.now();
  const watches = cleanTabWatches([
    { port: '240201', lane: 'passenger_standard', threshold: 20, createdAt: now - 1000, last: 30 },
    { port: '240201', lane: 'passenger_standard', threshold: 10, createdAt: now - 1000 },
    { port: '240201', lane: 'pedestrian_standard', threshold: 20, createdAt: now - 13 * 3600_000 },
    { port: 'x', lane: 'passenger_standard', threshold: 20, createdAt: now },
    { port: '240201', lane: 'passenger_ready', threshold: 7, createdAt: now },
  ], now);
  assert.equal(watches.length, 1, 'one per lane, expired and invalid dropped');
  const server = cleanServerAlerts([{ port: '240201', lane: 'passenger_standard', threshold: 20, method: 'email', token: 'abc', email: 'a@b.co' }]);
  assert.equal('email' in server[0], false, 'no address is kept in the browser');
});

test('messages and links are bilingual', () => {
  assert.match(alertMessage({ name: 'BOTA', lane: 'passenger_standard', threshold: 20, minutes: 15 }).body, /northbound standard car lane, at or under your 20-minute alert/);
  assert.match(alertMessage({ name: 'BOTA', lane: 'pedestrian_standard', threshold: 20, minutes: 15, lang: 'es' }).body, /fila peatonal hacia EE.UU./);
  assert.equal(crossingPath('x', 'es', 'passenger_sentri'), '/cruce/x/?lane=passenger_sentri');
  assert.equal(isValidEmail('a@b.co'), true);
  assert.equal(isValidEmail('a@b'), false);
});

test('push encryption matches the RFC 8291 example', () => {
  const out = encryptPayload('When I grow up, I want to be a watermelon', {
    p256dh: 'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4',
    auth: 'BTBZMqHH6r4Tts7J_aSIgg',
  }, { senderPrivateKey: 'yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw', salt: 'DGv6ra1nlYgDCS1FRnbzlw' });
  assert.equal(out.toString('base64url'),
    'DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN');
});

test('VAPID header verifies with the public key', () => {
  const keys = generateVapidKeys();
  const header = vapidAuthorization('https://fcm.googleapis.com/fcm/send/abc', { ...keys, subject: 'mailto:hello@borderpulse.com' });
  const jwt = /t=([^,]+)/.exec(header)[1];
  const [h, c, sig] = jwt.split('.');
  const pub = Buffer.from(keys.publicKey, 'base64url');
  const key = crypto.createPublicKey({ format: 'jwk', key: { kty: 'EC', crv: 'P-256', x: pub.subarray(1, 33).toString('base64url'), y: pub.subarray(33).toString('base64url') } });
  assert.ok(crypto.verify('sha256', Buffer.from(`${h}.${c}`), { key, dsaEncoding: 'ieee-p1363' }, Buffer.from(sig, 'base64url')));
  assert.equal(JSON.parse(Buffer.from(c, 'base64url')).aud, 'https://fcm.googleapis.com');
});

const sub = () => {
  const ecdh = crypto.createECDH('prime256v1'); ecdh.generateKeys();
  return { endpoint: 'https://fcm.googleapis.com/fcm/send/abc', keys: { p256dh: ecdh.getPublicKey().toString('base64url'), auth: crypto.randomBytes(16).toString('base64url') } };
};

test('push addresses are limited to browser push services', () => {
  assert.ok(validPushSubscription(sub()));
  assert.equal(validPushSubscription({ ...sub(), endpoint: 'https://evil.example/push' }), null);
  assert.equal(validPushSubscription({ ...sub(), endpoint: 'http://fcm.googleapis.com/x' }), null);
});

test('dispatch only accepts this repo collector on main', async () => {
  const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
  const jwk = { ...publicKey.export({ format: 'jwk' }), kid: 'k1' };
  const now = Date.now();
  const make = (claims) => {
    const h = Buffer.from(JSON.stringify({ alg: 'RS256', kid: 'k1' })).toString('base64url');
    const c = Buffer.from(JSON.stringify({
      iss: 'https://token.actions.githubusercontent.com', aud: DISPATCH_AUDIENCE, exp: Math.floor(now / 1000) + 300,
      repository: 'sbc1-code/borderpulse', ref: 'refs/heads/main',
      workflow_ref: 'sbc1-code/borderpulse/.github/workflows/fetch-cbp.yml@refs/heads/main', ...claims,
    })).toString('base64url');
    return `${h}.${c}.${crypto.sign('sha256', Buffer.from(`${h}.${c}`), privateKey).toString('base64url')}`;
  };
  const opts = { keys: [jwk], now };
  assert.equal((await verifyGithubToken(make({}), opts)).repository, 'sbc1-code/borderpulse');
  const watch = { ...opts, purpose: 'ad-navigation' };
  const adIdentity = {
    aud: 'https://borderpulse.com/api/ad-navigation',
    workflow_ref: 'sbc1-code/borderpulse/.github/workflows/ad-navigation.yml@refs/heads/main',
  };
  assert.equal((await verifyGithubToken(make(adIdentity), watch)).repository, 'sbc1-code/borderpulse');
  await assert.rejects(verifyGithubToken(make(adIdentity), opts), /audience/);
  await assert.rejects(verifyGithubToken(make({}), watch), /audience/);
  await assert.rejects(verifyGithubToken(make({ aud: adIdentity.aud }), watch), /workflow/);
  await assert.rejects(verifyGithubToken(make({ workflow_ref: adIdentity.workflow_ref }), opts), /workflow/);
  await assert.rejects(verifyGithubToken(make({ repository: 'someone/fork' }), opts), /repository/);
  await assert.rejects(verifyGithubToken(make({ ref: 'refs/heads/feature' }), opts), /ref/);
  await assert.rejects(verifyGithubToken(make({ workflow_ref: 'sbc1-code/borderpulse/.github/workflows/other.yml@refs/heads/main' }), opts), /workflow/);
  await assert.rejects(verifyGithubToken(make({ aud: 'https://example.com' }), opts), /audience/);
  await assert.rejects(verifyGithubToken(make({ exp: Math.floor(now / 1000) - 120 }), opts), /Expired/);
  const forged = make({}).split('.'); forged[1] = Buffer.from(JSON.stringify({ repository: 'x' })).toString('base64url');
  await assert.rejects(verifyGithubToken(forged.join('.'), opts), /signature/);
});

const ENV = {
  BLOB_READ_WRITE_TOKEN: 'x', ALERTS_SECRET: 's'.repeat(40), VAPID_PUBLIC_KEY: 'p', VAPID_PRIVATE_KEY: 'k',
  RESEND_API_KEY: 'r', ALERTS_FROM_EMAIL: 'BorderPulse <alerts@borderpulse.com>',
};
const CROSSINGS = { 240201: { slug: 'el-paso-bridge-of-the-americas-bota', name: { en: 'BOTA', es: 'Puente Libre' } } };

test('features stay off until their settings exist', () => {
  assert.deepEqual(alertConfig({}), { push: false, email: false, vapidPublicKey: null });
  assert.equal(alertConfig({ ...ENV, RESEND_API_KEY: '' }).email, false);
  assert.equal(alertConfig({ ...ENV, ALERTS_SECRET: 'short' }).push, false);
  assert.deepEqual(alertConfig(ENV), { push: true, email: true, vapidPublicKey: 'p' });
});

test('tokens are signed paths', () => {
  const p = recordPath('a', { port: '240201', lane: 'passenger_standard', threshold: 20, id: 'abcdefghijklmnop' });
  const token = makeToken(ENV.ALERTS_SECRET, p);
  assert.equal(readToken(ENV.ALERTS_SECRET, token).pathname, p);
  assert.equal(readToken('other'.repeat(10), token), null);
  const forged = `${Buffer.from(p.replace('240201', '240202')).toString('base64url')}.${token.split('.')[1]}`;
  assert.equal(readToken(ENV.ALERTS_SECRET, forged), null);
});

test('email alerts need confirmation, stop with one click, and are rate limited', async () => {
  const store = memoryStore();
  const sent = [];
  const mailer = { send: async (m) => { sent.push(m); } };
  const body = { method: 'email', port: '240201', lane: 'passenger_standard', threshold: 20, lang: 'es', email: 'viajero@example.com', consent: true };

  assert.equal((await subscribe({ ...body, consent: false }, { env: ENV, store, mailer, crossings: CROSSINGS })).status, 400);
  assert.equal((await subscribe(body, { env: {}, store, mailer, crossings: CROSSINGS })).status, 503);
  const r = await subscribe(body, { env: ENV, store, mailer, crossings: CROSSINGS });
  assert.equal(r.body.pending, true);
  assert.equal(sent.length, 1);
  assert.match(sent[0].subject, /Confirma/);
  assert.match(sent[0].text, /action=confirm/);
  assert.equal((await store.list('alerts/v1/a/')).length, 0, 'nothing active before confirmation');

  const spam = await subscribe({ ...body, website: 'http://spam' }, { env: ENV, store, mailer, crossings: CROSSINGS });
  assert.equal(spam.status, 200);
  assert.equal(sent.length, 1, 'honeypot sends nothing');

  for (let i = 1; i < MAX_CONFIRMATIONS_PER_DAY + 2; i += 1) await subscribe(body, { env: ENV, store, mailer, crossings: CROSSINGS });
  assert.equal(sent.length, MAX_CONFIRMATIONS_PER_DAY, 'confirmation emails capped per address per day');

  const c = await confirm(r.body.token, { env: ENV, store });
  assert.equal(c.ok, true);
  const active = await store.list('alerts/v1/a/');
  assert.equal(active.length, 1);
  assert.equal((await store.get(active[0])).email, 'viajero@example.com');
  assert.equal((await confirm(r.body.token, { env: ENV, store })).already, true, 'second click is harmless');

  await unsubscribe(r.body.token, { env: ENV, store });
  assert.equal((await store.list('alerts/v1/a/')).length, 0, 'the pending-link token also stops the active alert');
});

test('expired confirmation links do not activate', async () => {
  const store = memoryStore();
  const mailer = { send: async () => {} };
  const then = Date.now() - 49 * 3600_000;
  const r = await subscribe({ method: 'email', port: '240201', lane: 'passenger_standard', threshold: 20, email: 'a@example.com', consent: true }, { env: ENV, store, mailer, crossings: CROSSINGS, now: then });
  assert.equal((await confirm(r.body.token, { env: ENV, store })).ok, false);
  assert.equal((await store.list('alerts/v1/')).filter((p) => p.includes('/a/')).length, 0);
});

test('dispatch notifies matching alerts once, drops dead push addresses, and cools down', async () => {
  const store = memoryStore();
  const mailer = { sent: [], send: async (m) => { mailer.sent.push(m); } };
  const pushes = [];
  let gone = false;
  const pusher = { send: async (s, m) => { pushes.push(m); return gone ? { ok: false, gone: true, status: 410 } : { ok: true, gone: false, status: 201 }; } };
  const deps = { env: ENV, store, mailer, crossings: CROSSINGS };
  await subscribe({ method: 'push', port: '240201', lane: 'passenger_standard', threshold: 20, lang: 'en', subscription: sub() }, deps);
  await subscribe({ method: 'push', port: '240201', lane: 'passenger_standard', threshold: 10, lang: 'en', subscription: sub() }, deps);
  const e = await subscribe({ method: 'email', port: '240201', lane: 'passenger_standard', threshold: 30, lang: 'es', email: 'b@example.com', consent: true }, deps);
  await confirm(e.body.token, { env: ENV, store });
  mailer.sent.length = 0;

  const events = describeEvents(payload(50, 25), payload(12, 30));
  const now = Date.now();
  const counts = await dispatch(events, { env: ENV, store, mailer, pusher, now });
  assert.equal(counts.matched, 2, 'the 10-minute alert is not reached by 12');
  assert.equal(counts.push, 1);
  assert.equal(counts.email, 1);
  assert.match(pushes[0].body, /12 min/);
  assert.match(pushes[0].url, /\/crossing\/el-paso-bridge-of-the-americas-bota\/$/);
  assert.match(mailer.sent[0].text, /\/cruce\/el-paso-bridge-of-the-americas-bota\//);
  assert.ok(mailer.sent[0].unsubscribeUrl.includes('action=unsubscribe'));

  const again = await dispatch(events, { env: ENV, store, mailer, pusher, now: now + 15 * 60_000 });
  assert.equal(again.cooling, 2, 'no repeat within the cooldown');

  gone = true;
  const later = await dispatch(events, { env: ENV, store, mailer, pusher, now: now + ALERT_COOLDOWN_MS + 1 });
  assert.equal(later.removed, 1);
  assert.equal(later.cooling, 1, 'email waits a full day between sends');
  assert.equal((await store.list('alerts/v1/a/')).length, 2);

  assert.deepEqual(await dispatch(events, { env: {}, store, mailer, pusher }), { events: 1, matched: 0, push: 0, email: 0, removed: 0, failed: 0, skipped: 0, cooling: 0, capped: 0 }, 'off without settings');
});

test('email stops at the daily cap instead of overrunning the free tier', async () => {
  const store = memoryStore();
  const mailer = { sent: [], send: async (m) => { mailer.sent.push(m); } };
  const env = { ...ENV, ALERTS_EMAIL_DAILY_CAP: '2' };
  const deps = { env, store, mailer, crossings: CROSSINGS };
  const a = await subscribe({ method: 'email', port: '240201', lane: 'passenger_standard', threshold: 20, email: 'a@example.com', consent: true }, deps);
  const b = await subscribe({ method: 'email', port: '240201', lane: 'passenger_standard', threshold: 30, email: 'b@example.com', consent: true }, deps);
  const c = await subscribe({ method: 'email', port: '240201', lane: 'passenger_standard', threshold: 45, email: 'c@example.com', consent: true }, deps);
  assert.equal(c.status, 503, 'third confirmation refused today');
  await confirm(a.body.token, { env, store });
  await confirm(b.body.token, { env, store });
  const counts = await dispatch(describeEvents(payload(50, 25), payload(12, 30)), { env, store, mailer, pusher: null });
  assert.equal(counts.email, 0);
  assert.equal(counts.capped, 2);
});

test('cleanup removes stale signups and old counters only', async () => {
  const now = Date.now();
  const store = memoryStore();
  await store.put('alerts/v1/p/240201/passenger_standard/20/aaaaaaaaaaaaaaaa.json', {});
  store.data.get('alerts/v1/p/240201/passenger_standard/20/aaaaaaaaaaaaaaaa.json').uploadedAt = new Date(now - 72 * 3600_000);
  await store.put('alerts/v1/p/240201/passenger_standard/20/bbbbbbbbbbbbbbbb.json', {});
  await store.put('alerts/v1/rl/h/20200101-x', {});
  await store.put(`alerts/v1/rl/h/${new Date(now).toISOString().slice(0, 10).replace(/-/g, '')}-y`, {});
  const result = await cleanup({ store, now });
  assert.deepEqual(result, { pendingRemoved: 1, markersRemoved: 1 });
  assert.equal((await store.list('alerts/v1/')).length, 2);
});
