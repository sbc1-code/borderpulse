import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import matter from 'gray-matter';
import { run } from './mega-build.mjs';
import {
  buildFactSheet, checkVersion, crossingFacts, loadManifest, validateMegaBuildPosts,
} from './lib/mega-build.mjs';
import { frontmatterSchema } from '../src/lib/blog-schema.js';

const repo = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');

// A throwaway copy of what the generator reads, so tests never touch the real blog.
function tmpRoot() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mega-build-'));
  for (const rel of ['scripts/mega-build', 'scripts/lib/prompts', 'public/data/aggregates', 'src/content/blog']) {
    fs.mkdirSync(path.join(dir, rel), { recursive: true });
  }
  fs.cpSync(path.join(repo, 'scripts/mega-build/manifest.json'), path.join(dir, 'scripts/mega-build/manifest.json'));
  fs.cpSync(path.join(repo, 'scripts/lib/prompts/mega-build.md'), path.join(dir, 'scripts/lib/prompts/mega-build.md'));
  fs.cpSync(path.join(repo, 'public/data/aggregates'), path.join(dir, 'public/data/aggregates'), { recursive: true });
  fs.cpSync(path.join(repo, 'public/data/crossings.json'), path.join(dir, 'public/data/crossings.json'));
  return dir;
}

const delRio = () => loadManifest(repo).topics.find((t) => t.key === 'del-rio');

// Writes prose that only uses figures from the del-rio fact sheet.
function goodOutput(sheet) {
  const c = sheet.crossings[0];
  const light = c.lightest_hours_all_week[0];
  const heavy = c.heaviest_hours_all_week[0];
  const para = `Waits at Del Rio stay short most of the day. The typical northbound wait in the last ${c.lookback_days} days was ${c.overall_median_minutes} minutes. `;
  const body = (lang) => [
    lang === 'es' ? '## Lo que dicen los datos' : '## What the data shows',
    para.repeat(14),
    lang === 'es' ? '## Cómo usar esto' : '## How to use this',
    `${para.repeat(12)}Check the [live page](${lang === 'es' ? c.live_page_es : c.live_page_en}) and the [hour by hour view](${c.best_time_page}).`,
  ].join('\n\n');
  return {
    en: {
      title: 'Best time to cross Del Rio',
      description: `Del Rio waits peak around ${heavy.hour_en} at ${heavy.median_minutes} minutes and drop to ${light.median_minutes} late at night, from CBP data.`,
      tags: ['best-time-to-cross'],
      lead: `The lightest hour at Del Rio is ${light.hour_en}, with a median of ${light.median_minutes} minutes. The heaviest stretch is around ${heavy.hour_en} at ${heavy.median_minutes}.`,
      body: body('en'),
    },
    es: {
      title: 'Mejor hora para cruzar Del Rio',
      description: `La espera en Del Rio sube cerca de las ${heavy.hour_es} con ${heavy.median_minutes} minutos y baja a ${light.median_minutes} de madrugada, según CBP.`,
      tags: ['mejor-hora'],
      lead: `La hora más ligera en Del Rio es la ${light.hour_es}, con una mediana de ${light.median_minutes} minutos. Lo más pesado es cerca de las ${heavy.hour_es}, con ${heavy.median_minutes}.`,
      body: body('es'),
    },
  };
}

function fakeClient(outputs) {
  const calls = [];
  return {
    calls,
    messages: {
      stream(params) {
        calls.push(params);
        const out = outputs[Math.min(calls.length - 1, outputs.length - 1)];
        return {
          finalMessage: async () => ({
            stop_reason: 'end_turn',
            usage: { input_tokens: 6000, output_tokens: 5000 },
            content: [{ type: 'text', text: JSON.stringify(out) }],
          }),
        };
      },
    },
  };
}

test('dry run plans every topic and writes nothing', async () => {
  const root = tmpRoot();
  const r = await run({ MEGA_DRY_RUN: 'true' }, { root, log: () => {} });
  assert.equal(r.written.length, 12);
  assert.equal(r.spentUsd, 0);
  assert.deepEqual(fs.readdirSync(path.join(root, 'src/content/blog')), []);
});

test('a valid draft becomes an EN/ES pair with a published fact sheet that passes the build check', async () => {
  const root = tmpRoot();
  const sheet = buildFactSheet(root, delRio());
  const client = fakeClient([goodOutput(sheet)]);
  const r = await run({ MEGA_DRY_RUN: 'false', MEGA_ONLY: 'del-rio', MEGA_DATE: '2026-12-02' }, { root, client, log: () => {} });
  assert.equal(r.written.length, 1);
  assert.equal(client.calls.length, 1);
  assert.ok(client.calls[0].output_config.format.schema);
  assert.equal(client.calls[0].tool_choice, undefined);
  const en = matter(fs.readFileSync(path.join(root, 'src/content/blog/best-time-to-cross-del-rio.mdx'), 'utf8'));
  const es = matter(fs.readFileSync(path.join(root, 'src/content/blog/mejor-hora-para-cruzar-del-rio.mdx'), 'utf8'));
  for (const post of [en, es]) {
    const fm = frontmatterSchema.parse(post.data);
    assert.equal(fm.source, 'mega-build');
    assert.equal(fm.humanEdited, false);
    assert.equal(fm.translationKey, 'mega-del-rio');
    assert.match(post.content, /<BestTimeChart slug="del-rio"/);
    assert.match(post.content, /\/data\/mega-build\/del-rio\.json/);
    assert.doesNotMatch(post.content, /InArticleAd|Adsterra/);
  }
  assert.ok(fs.existsSync(path.join(root, 'public/data/mega-build/del-rio.json')));
  assert.equal(validateMegaBuildPosts(root), 1);
});

test('an invented figure is rejected and sent back once with the reason', async () => {
  const root = tmpRoot();
  const sheet = buildFactSheet(root, delRio());
  const bad = goodOutput(sheet);
  bad.en.lead += ' Most trips take 47 minutes.';
  const client = fakeClient([bad, goodOutput(sheet)]);
  const r = await run({ MEGA_DRY_RUN: 'false', MEGA_ONLY: 'del-rio', MEGA_DATE: '2026-12-02' }, { root, client, log: () => {} });
  assert.equal(client.calls.length, 2);
  assert.match(client.calls[1].messages[0].content, /number 47 is not in the fact sheet/);
  assert.equal(r.written[0].attempts, 2);
});

test('two failed drafts write nothing', async () => {
  const root = tmpRoot();
  const sheet = buildFactSheet(root, delRio());
  const bad = goodOutput(sheet);
  bad.es.body += '\n\nEs un cruce seguro — siempre.';
  const r = await run({ MEGA_DRY_RUN: 'false', MEGA_ONLY: 'del-rio', MEGA_DATE: '2026-12-02' }, { root, client: fakeClient([bad]), log: () => {} });
  assert.equal(r.written.length, 0);
  assert.equal(r.failed.length, 1);
  assert.deepEqual(fs.readdirSync(path.join(root, 'src/content/blog')), []);
});

test('checker rejects links, markup and words the site does not allow', () => {
  const sheet = buildFactSheet(repo, delRio());
  const v = goodOutput(sheet).en;
  const cases = [
    ['[CBP](https://example.com/)', /written-out URL|not allowed/],
    ['[other](/crossing/san-ysidro/)', /not allowed/],
    ['<InArticleAd />', /tag/],
    ['A safe crossing.', /safe/],
    ['Fast, then slow — then fast.', /dash/],
    ['{props}', /brace/],
  ];
  for (const [extra, re] of cases) {
    const problems = checkVersion({ ...v, body: `${v.body}\n\n${extra}` }, 'en', sheet);
    assert.ok(problems.some((p) => re.test(p)), `${extra} should fail: ${problems.join('; ')}`);
  }
  assert.deepEqual(checkVersion(v, 'en', sheet), []);
});

test('the spending cap stops the run before any call that could exceed it', async () => {
  const root = tmpRoot();
  const client = fakeClient([{}]);
  const r = await run({ MEGA_DRY_RUN: 'false', MEGA_MAX_USD: '0.10', MEGA_DATE: '2026-12-02' }, { root, client, log: () => {} });
  assert.equal(client.calls.length, 0);
  assert.equal(r.written.length, 0);
});

test('a hand edit that adds an unchecked figure fails the build check', async () => {
  const root = tmpRoot();
  const sheet = buildFactSheet(root, delRio());
  await run({ MEGA_DRY_RUN: 'false', MEGA_ONLY: 'del-rio', MEGA_DATE: '2026-12-02' }, { root, client: fakeClient([goodOutput(sheet)]), log: () => {} });
  const file = path.join(root, 'src/content/blog/best-time-to-cross-del-rio.mdx');
  fs.writeFileSync(file, fs.readFileSync(file, 'utf8').replace('## What the data shows', '## What the data shows\n\nLines hit 140 minutes on holidays.'));
  assert.throws(() => validateMegaBuildPosts(root), /number 140/);
});

test('hours when a port is closed never count as short waits', () => {
  const agg = JSON.parse(fs.readFileSync(path.join(repo, 'public/data/aggregates/del-rio.json'), 'utf8'));
  const open24 = crossingFacts('del-rio', agg, { hours: '24 hrs/day' });
  const daytime = crossingFacts('del-rio', agg, { hours: '8 am-6 pm' });
  assert.ok(open24.lightest_day_hour_cells.some((c) => /AM/.test(c.hour_en) && Number(c.hour_en.split(' ')[0]) < 8));
  for (const c of [...daytime.lightest_day_hour_cells, ...daytime.lightest_hours_all_week]) {
    const [n, ap] = c.hour_en.split(' ');
    const h = (Number(n) % 12) + (ap === 'PM' ? 12 : 0);
    assert.ok(h >= 8 && h < 18, `${c.hour_en} is outside 8 AM to 6 PM`);
  }
});

test('the job will not spend after its last day', async () => {
  const root = tmpRoot();
  const client = fakeClient([{}]);
  await assert.rejects(run({ MEGA_DRY_RUN: 'false', MEGA_DATE: '2026-12-11' }, { root, client, log: () => {} }), /ended on 2026-12-10/);
  assert.equal(client.calls.length, 0);
});
