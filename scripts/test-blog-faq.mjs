import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import matter from 'gray-matter';
import { faqAnswersMissing, frontmatterSchema, visibleText } from '../src/lib/blog-schema.js';
import { blogFaqJsonLd } from '../src/lib/blogFaq.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const blogDir = path.join(root, 'src/content/blog');
const base = {
  title: 'Medication guide', slug: 'medication-guide', date: '2026-12-04', author: 'sebastian', pillar: 'policy-programs', lang: 'en',
  description: 'What CBP allows for medication bought in Mexico, with the federal limits and the official sources to check.',
};
const item = { q: 'Can you bring tramadol back from Mexico?', a: 'Only up to 50 tablets, declared to CBP.' };

test('faq is optional and takes a list of question and answer pairs', () => {
  assert.equal(frontmatterSchema.parse(base).faq, undefined);
  assert.deepEqual(frontmatterSchema.parse({ ...base, faq: [item] }).faq, [item]);
  assert.equal(frontmatterSchema.safeParse({ ...base, faq: [] }).success, false);
  assert.equal(frontmatterSchema.safeParse({ ...base, faq: [{ q: 'Question?' }] }).success, false);
  assert.equal(frontmatterSchema.safeParse({ ...base, faq: [{ q: '', a: 'Answer.' }] }).success, false);
  assert.equal(frontmatterSchema.safeParse({ ...base, faq: Array(13).fill(item) }).success, false);
});

test('faq becomes FAQPage structured data in the post language', () => {
  const ld = blogFaqJsonLd({ lang: 'es', faq: [item] }, 'https://borderpulse.com/blog/x/');
  assert.equal(ld['@type'], 'FAQPage');
  assert.equal(ld.inLanguage, 'es-MX');
  assert.equal(ld.mainEntity[0]['@type'], 'Question');
  assert.equal(ld.mainEntity[0].name, item.q);
  assert.equal(ld.mainEntity[0].acceptedAnswer.text, item.a);
  assert.equal(blogFaqJsonLd({ lang: 'en' }, 'x'), null);
});

test('an answer counts as visible only when the body says it word for word', () => {
  const body = '- **Tramadol:** Only up to 50 tablets,\n  declared to [CBP](https://www.cbp.gov/).';
  assert.equal(visibleText(body), '- Tramadol: Only up to 50 tablets, declared to CBP.');
  assert.deepEqual(faqAnswersMissing([item], body), []);
  assert.deepEqual(faqAnswersMissing([{ ...item, a: 'Up to 90 tablets.' }], body), [item.q]);
  assert.deepEqual(faqAnswersMissing(undefined, body), []);
});

test('every published post with a faq shows each answer in its visible text', () => {
  let withFaq = 0;
  for (const file of fs.readdirSync(blogDir).filter((f) => f.endsWith('.mdx'))) {
    const { data, content } = matter(fs.readFileSync(path.join(blogDir, file), 'utf8'));
    const fm = frontmatterSchema.parse(data);
    if (!fm.faq) continue;
    withFaq += 1;
    assert.deepEqual(faqAnswersMissing(fm.faq, content), [], `${file}: faq answers missing from the visible text`);
  }
  assert.ok(withFaq >= 2, 'the medication guides (EN/ES) carry a faq');
});
