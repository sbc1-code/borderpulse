#!/usr/bin/env node
// One-time Claude API page build. Run by .github/workflows/mega-build.yml
// (manual trigger only). See docs/MEGA-BUILD.md.
//
// Env:
//   MEGA_DRY_RUN   "true" (default) builds fact sheets and prompts, calls nothing
//   MEGA_MODEL     claude-opus-5-5 (default) or claude-sonnet-5-5
//   MEGA_MAX_USD   hard spending cap for this run (default 10)
//   MEGA_MAX_PAGES max pages to write; each topic is 2 pages (default 24)
//   MEGA_ONLY      optional comma list of topic keys
//   MEGA_LAST_DAY  no API calls after this date, Pacific time (default 2026-12-10)
//   ANTHROPIC_API_KEY  required unless dry run

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  RECEIPT_DIR, loadManifest, buildFactSheet, sheetHash, checkVersion, assemblePost,
} from './lib/mega-build.mjs';

const defaultRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// USD per million tokens (input, output). Thinking tokens bill as output.
export const PRICES = {
  'claude-opus-5-5': { input: 4, output: 20 },
  'claude-sonnet-5-5': { input: 2, output: 10 },
};
const MAX_TOKENS = 16000;
const EST_INPUT_TOKENS = 9000; // system prompt + fact sheet, measured from dry runs

const VERSION_SCHEMA = {
  type: 'object',
  properties: {
    title: { type: 'string' },
    description: { type: 'string' },
    tags: { type: 'array', items: { type: 'string' } },
    lead: { type: 'string' },
    body: { type: 'string' },
  },
  required: ['title', 'description', 'tags', 'lead', 'body'],
  additionalProperties: false,
};
const OUTPUT_SCHEMA = {
  type: 'object',
  properties: { en: VERSION_SCHEMA, es: VERSION_SCHEMA },
  required: ['en', 'es'],
  additionalProperties: false,
};

export function worstCaseUsd(model) {
  const p = PRICES[model];
  return (EST_INPUT_TOKENS * p.input + MAX_TOKENS * p.output) / 1e6;
}

export function usageUsd(model, usage) {
  const p = PRICES[model];
  const input = (usage.input_tokens || 0) + (usage.cache_creation_input_tokens || 0) * 1.25 + (usage.cache_read_input_tokens || 0) * 0.1;
  return (input * p.input + (usage.output_tokens || 0) * p.output) / 1e6;
}

function todayPacific() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles' }).format(new Date());
}

function userPrompt(sheet, problems) {
  let text = `Fact sheet:\n\n${JSON.stringify(sheet, null, 2)}\n\nWrite the English and Spanish article for ${sheet.place_en}.`;
  if (problems?.length) {
    text += `\n\nYour last draft was rejected by the checker. Fix every problem and keep everything else:\n- ${problems.join('\n- ')}`;
  }
  return text;
}

async function callModel(client, model, system, sheet, problems) {
  const stream = client.messages.stream({
    model,
    max_tokens: MAX_TOKENS,
    system: [{ type: 'text', text: system, cache_control: { type: 'ephemeral' } }],
    messages: [{ role: 'user', content: userPrompt(sheet, problems) }],
    output_config: { effort: 'medium', format: { type: 'json_schema', schema: OUTPUT_SCHEMA } },
  });
  const msg = await stream.finalMessage();
  if (msg.stop_reason === 'refusal') return { msg, error: 'refusal' };
  if (msg.stop_reason === 'max_tokens') return { msg, error: 'hit max_tokens' };
  const text = msg.content.filter((b) => b.type === 'text').map((b) => b.text).join('');
  try {
    return { msg, out: JSON.parse(text) };
  } catch {
    return { msg, error: 'output was not JSON' };
  }
}

export async function run(env = process.env, { client: injectedClient, log = console.log, root = defaultRoot } = {}) {
  const dryRun = String(env.MEGA_DRY_RUN ?? 'true') !== 'false';
  const model = env.MEGA_MODEL || 'claude-opus-5-5';
  if (!PRICES[model]) throw new Error(`MEGA_MODEL must be one of ${Object.keys(PRICES).join(', ')}`);
  const maxUsd = Number(env.MEGA_MAX_USD ?? 10);
  const maxPages = Number(env.MEGA_MAX_PAGES ?? 24);
  if (!(maxUsd > 0) || !(maxPages > 0)) throw new Error('MEGA_MAX_USD and MEGA_MAX_PAGES must be positive numbers');
  const only = (env.MEGA_ONLY || '').split(',').map((s) => s.trim()).filter(Boolean);
  const date = env.MEGA_DATE || todayPacific();

  const manifest = loadManifest(root);
  const system = fs.readFileSync(path.join(root, 'scripts/lib/prompts/mega-build.md'), 'utf8');
  const blogDir = path.join(root, 'src/content/blog');
  const result = { dryRun, model, maxUsd, maxPages, spentUsd: 0, written: [], skipped: [], failed: [] };

  // One-time job: it refuses to spend after the owner's last day.
  const lastDay = env.MEGA_LAST_DAY || '2026-12-10';
  if (!dryRun && date > lastDay) throw new Error(`This one-time build ended on ${lastDay}. Change MEGA_LAST_DAY in the workflow only with the owner's yes.`);

  const topics = manifest.topics.filter((t) => !only.length || only.includes(t.key));
  let client = injectedClient;
  if (!dryRun && !client) {
    if (!env.ANTHROPIC_API_KEY) throw new Error('ANTHROPIC_API_KEY is not set. Add it as a repository secret, or run with dry_run.');
    const { default: Anthropic } = await import('@anthropic-ai/sdk');
    client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY, maxRetries: 3 });
  }

  for (const topic of topics) {
    const enFile = path.join(blogDir, `${topic.slugEn}.mdx`);
    const esFile = path.join(blogDir, `${topic.slugEs}.mdx`);
    if (fs.existsSync(enFile) || fs.existsSync(esFile)) { result.skipped.push({ key: topic.key, reason: 'already published' }); continue; }
    if (result.written.length + 2 > maxPages) { result.skipped.push({ key: topic.key, reason: 'page cap reached' }); continue; }
    const sheet = buildFactSheet(root, topic);
    if (!sheet.crossings.length) { result.skipped.push({ key: topic.key, reason: 'not enough data' }); continue; }

    if (dryRun) {
      result.written.push({ key: topic.key, slugs: [topic.slugEn, topic.slugEs], crossings: sheet.crossings.map((c) => c.slug), dropped: sheet.left_out_for_too_little_data });
      continue;
    }

    let problems = [];
    let done = false;
    const usage = [];
    for (let attempt = 1; attempt <= 2 && !done; attempt++) {
      if (result.spentUsd + worstCaseUsd(model) > maxUsd) { problems = ['spending cap reached']; break; }
      const { msg, out, error } = await callModel(client, model, system, sheet, problems);
      const cost = usageUsd(model, msg.usage || {});
      result.spentUsd += cost;
      usage.push({ attempt, ...msg.usage, usd: Number(cost.toFixed(4)) });
      if (error) { problems = [error]; if (error === 'refusal') break; continue; }
      problems = [...checkVersion(out.en, 'en', sheet), ...checkVersion(out.es, 'es', sheet)];
      if (problems.length) continue;
      const en = assemblePost({ topic, sheet, version: out.en, lang: 'en', date });
      const es = assemblePost({ topic, sheet, version: out.es, lang: 'es', date });
      fs.mkdirSync(path.join(root, RECEIPT_DIR), { recursive: true });
      const receipt = {
        topic: topic.key, generatedOn: date, model, usage,
        posts: { en: `/blog/${en.slug}/`, es: `/blog/${es.slug}/` },
        factSheetSha256: sheetHash(sheet), factSheet: sheet,
      };
      fs.writeFileSync(path.join(root, RECEIPT_DIR, `${topic.key}.json`), `${JSON.stringify(receipt, null, 2)}\n`);
      fs.writeFileSync(enFile, en.mdx, { flag: 'wx' });
      fs.writeFileSync(esFile, es.mdx, { flag: 'wx' });
      result.written.push({ key: topic.key, slugs: [en.slug, es.slug], attempts: attempt });
      done = true;
    }
    if (!done) result.failed.push({ key: topic.key, problems: problems.slice(0, 8) });
    log(`[mega-build] ${topic.key}: ${done ? 'written' : 'failed'} (spent so far $${result.spentUsd.toFixed(2)})`);
    if (result.spentUsd + worstCaseUsd(model) > maxUsd) {
      for (const t of topics.slice(topics.indexOf(topic) + 1)) result.skipped.push({ key: t.key, reason: 'spending cap reached' });
      break;
    }
  }

  result.spentUsd = Number(result.spentUsd.toFixed(4));
  result.worstCasePerTopicUsd = Number(worstCaseUsd(model).toFixed(2));
  return result;
}

function summaryMarkdown(r) {
  const lines = [
    `## Mega build ${r.dryRun ? '(dry run, nothing called)' : ''}`,
    '',
    `Model: ${r.model}. Cap: $${r.maxUsd}. Spent: $${r.spentUsd}. Worst case per topic: $${r.worstCasePerTopicUsd}.`,
    '',
    `Pages ${r.dryRun ? 'planned' : 'written'}: ${r.written.length * 2}`,
    ...r.written.map((w) => `- ${w.key}: ${w.slugs.join(', ')}`),
  ];
  if (r.failed.length) lines.push('', 'Failed checks (nothing written):', ...r.failed.map((f) => `- ${f.key}: ${f.problems.join('; ')}`));
  if (r.skipped.length) lines.push('', 'Skipped:', ...r.skipped.map((s) => `- ${s.key}: ${s.reason}`));
  return lines.join('\n');
}

if (import.meta.url === `file://${process.argv[1]}`) {
  run().then((r) => {
    const md = summaryMarkdown(r);
    console.log(md);
    if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${md}\n`);
    if (process.env.MEGA_RESULT_FILE) fs.writeFileSync(process.env.MEGA_RESULT_FILE, JSON.stringify(r, null, 2));
  }).catch((err) => {
    console.error(`[mega-build] ${err.message}`);
    process.exit(1);
  });
}
