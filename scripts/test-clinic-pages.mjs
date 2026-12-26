import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { clinicPages, isClinicPath } from '../src/lib/clinicPages.js';
import { track } from '../src/lib/analytics.js';

const root = new URL('../', import.meta.url);

test('Juárez medical guides stay isolated from analytics and carry no request form', () => {
  assert.equal(clinicPages.size, 6);
  assert.equal(isClinicPath('/blog/'), false);
  for (const slug of clinicPages) {
    assert.ok(isClinicPath(`/blog/${slug}`) && isClinicPath(`/blog/${slug}/`));
    const source = fs.readFileSync(new URL(`src/content/blog/${slug}.mdx`, root), 'utf8');
    assert.doesNotMatch(source, /<ClinicRequest\b/);
    const file = new URL(`dist/blog/${slug}/index.html`, root);
    if (!fs.existsSync(file)) continue;
    const page = fs.readFileSync(file, 'utf8');
    assert.match(page, /name="clinic-page"/);
    assert.match(page, /script-src 'self'; connect-src 'self'/);
    assert.doesNotMatch(page, /<script[^>]+src="https?:/i);
  }
});

test('links to medical guides omit the guide event even on the referring page', () => {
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
