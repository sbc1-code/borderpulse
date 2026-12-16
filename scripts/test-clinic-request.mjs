import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { clinicPages, isClinicPath } from '../src/lib/clinicPages.js';
import { track } from '../src/lib/analytics.js';
import {
  LEAD_INBOX, MIN_FILL_MS, NOTE_MAX, TREATMENTS, TIMINGS,
  validateRequest, buildRequestEmail, mailtoUrl, cleanPhone,
} from '../src/lib/clinicRequest.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const good = {
  name: 'Ana Pérez', replyBy: 'email', whatsapp: '', treatment: 'dental-implants',
  timing: 'this-month', note: '', consent: true, website: '',
};
const slow = { elapsedMs: MIN_FILL_MS + 1 };

test('a complete request passes', () => {
  assert.deepEqual(validateRequest(good, slow), { ok: true, errors: [], spam: false });
});

test('missing fields are named, consent is required', () => {
  const r = validateRequest({ replyBy: 'email' }, slow);
  assert.equal(r.ok, false);
  assert.deepEqual(r.errors, ['name', 'treatment', 'timing', 'consent']);
  assert.ok(validateRequest({ ...good, consent: 'yes' }, slow).errors.includes('consent'));
});

test('unknown enum values are rejected', () => {
  const r = validateRequest({ ...good, treatment: 'surgery', timing: 'tomorrow', replyBy: 'fax' }, slow);
  assert.deepEqual(r.errors, ['replyBy', 'treatment', 'timing']);
});

test('WhatsApp needs 10 to 15 digits', () => {
  assert.ok(validateRequest({ ...good, replyBy: 'whatsapp', whatsapp: '555-0123' }, slow).errors.includes('whatsapp'));
  assert.equal(validateRequest({ ...good, replyBy: 'whatsapp', whatsapp: '+1 (915) 555-0123' }, slow).ok, true);
  assert.equal(validateRequest({ ...good, replyBy: 'whatsapp', whatsapp: '+52 656 123 4567' }, slow).ok, true);
  assert.equal(cleanPhone(' +52 (656) 123-4567 '), '+526561234567');
});

test('note is capped', () => {
  assert.ok(validateRequest({ ...good, note: 'x'.repeat(NOTE_MAX + 1) }, slow).errors.includes('note'));
});

test('honeypot and too-fast submits are spam; missing fields still show first', () => {
  assert.equal(validateRequest({ ...good, website: 'http://spam' }, slow).spam, true);
  assert.equal(validateRequest(good, { elapsedMs: 500 }).spam, true);
  assert.equal(validateRequest(good, {}).ok, true, 'no timing info counts as a person');
  const early = validateRequest({ replyBy: 'email' }, { elapsedMs: 10 });
  assert.equal(early.spam, false);
  assert.ok(early.errors.length > 0);
});

test('email goes to the lead inbox with labels, page and consent line', () => {
  const en = buildRequestEmail({ ...good, replyBy: 'whatsapp', whatsapp: '+1 915 555 0123', note: '  Two implants ' }, { lang: 'en', slug: 'dentist-in-juarez-from-el-paso-new-mexico' });
  assert.equal(en.to, LEAD_INBOX);
  assert.equal(en.subject, 'Request from BorderPulse');
  assert.match(en.body, /^Treatment: Implants, bridges or dentures$/m);
  assert.match(en.body, /^Name: Ana Pérez$/m);
  assert.match(en.body, /^Reply by: WhatsApp \+19155550123$/m);
  assert.match(en.body, /^When: This month$/m);
  assert.match(en.body, /^Note: Two implants$/m);
  assert.match(en.body, /I agree that BorderPulse may share this request/);
  assert.match(en.body, /Page: https:\/\/borderpulse\.com\/blog\/dentist-in-juarez-from-el-paso-new-mexico\/$/m);

  const es = buildRequestEmail(good, { lang: 'es', slug: 'dentista-en-juarez-desde-el-paso-nuevo-mexico' });
  assert.equal(es.subject, 'Solicitud desde BorderPulse');
  assert.match(es.body, /^Tratamiento: Implantes, puentes o dentaduras$/m);
  assert.match(es.body, /^Responder por: Correo/m);
  assert.match(es.body, /^Nota: \(ninguna\)$/m);
});

test('links to clinic forms omit the guide event even on the referring page', () => {
  const events = [];
  const previous = globalThis.window;
  try {
    globalThis.window = { umami: { track: (event, data) => events.push(data.slug) } };
    for (const slug of clinicPages) track('guide-open', { slug });
    track('guide-open', { slug: 'laredo-bridge-cameras' });
    assert.deepEqual(events, ['laredo-bridge-cameras']);
  } finally {
    if (previous === undefined) delete globalThis.window;
    else globalThis.window = previous;
  }
});

test('clinic forms do not report focus, draft creation or copying to analytics', () => {
  const src = fs.readFileSync(path.join(root, 'src/components/blog/ClinicRequest.jsx'), 'utf8');
  assert.doesNotMatch(src, /lib\/analytics|\bumami\b|\btrack\s*\(|clinic-request-(start|submit|copy)/i);
});

test('mailto URL encodes subject and body', () => {
  const url = mailtoUrl({ to: LEAD_INBOX, subject: 'A & B', body: 'line1\nline2' });
  assert.equal(url, 'mailto:hello@borderpulse.com?subject=A%20%26%20B&body=line1%0Aline2');
});

test('every option has EN and ES labels', () => {
  for (const o of [...TREATMENTS, ...TIMINGS]) {
    assert.ok(o.id && o.en && o.es, o.id);
  }
});

// The six Juárez medical guides carry the form once, after the guide's opening
// answer (value first), never above the first section.
const GUIDES = {
  'medical-trip-to-juarez-from-el-paso': 'medical',
  'viaje-medico-a-juarez-desde-el-paso': 'medical',
  'dentist-in-juarez-from-el-paso-new-mexico': 'dental',
  'dentista-en-juarez-desde-el-paso-nuevo-mexico': 'dental',
  'pharmacy-in-juarez-from-el-paso': 'pharmacy',
  'farmacia-en-juarez-desde-el-paso': 'pharmacy',
};

test('the isolated document list matches every guide that contains the form', () => {
  const dir = path.join(root, 'src/content/blog');
  const guides = fs.readdirSync(dir).filter(file => file.endsWith('.mdx') &&
    /<ClinicRequest\b/.test(fs.readFileSync(path.join(dir, file), 'utf8'))).map(file => file.slice(0, -4));
  assert.deepEqual(new Set(guides), clinicPages);
  assert.equal(isClinicPath('/blog/'), false);
  for (const slug of guides) {
    assert.ok(isClinicPath(`/blog/${slug}`) && isClinicPath(`/blog/${slug}/`));
    const file = path.join(root, 'dist/blog', slug, 'index.html');
    if (!fs.existsSync(file)) continue;
    const page = fs.readFileSync(file, 'utf8');
    assert.match(page, /name="clinic-page"/);
    assert.match(page, /script-src 'self'; connect-src 'self'/);
    assert.doesNotMatch(page, /<script[^>]+src="https?:/i);
  }
});

test('Juárez medical guides place the form once, after the opening answer', () => {
  for (const [slug, topic] of Object.entries(GUIDES)) {
    const src = fs.readFileSync(path.join(root, 'src/content/blog', `${slug}.mdx`), 'utf8');
    const body = src.split(/^---$/m).slice(2).join('---');
    const tag = `<ClinicRequest topic="${topic}" />`;
    assert.equal(body.split(tag).length - 1, 1, `${slug}: one form`);
    assert.equal((body.match(/<ClinicRequest\b/g) || []).length, 1, `${slug}: no other form`);
    const firstSection = body.indexOf('\n## ');
    const secondSection = body.indexOf('\n## ', firstSection + 1);
    assert.ok(body.indexOf(tag) > secondSection, `${slug}: form must come after the opening answer`);
    assert.match(src, new RegExp(`^${tag}$`, 'm'), `${slug}: on its own line so prerender drops it`);
  }
});

test('the form component is registered for MDX', () => {
  const src = fs.readFileSync(path.join(root, 'src/components/blog/MdxComponents.jsx'), 'utf8');
  assert.match(src, /import ClinicRequest from '\.\/ClinicRequest';/);
  assert.match(src, /^\s+ClinicRequest,$/m);
});
