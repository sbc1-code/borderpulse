import { z } from 'zod';

export const PILLARS = ['data-analysis', 'crossing-guides', 'policy-programs', 'traveler-tips'];
export const LANGS = ['en', 'es'];

export const officialSourceSchema = z.object({
  label: z.string().min(1),
  url: z.string().url(),
});

// Destination guides: places worth a trip within about two hours of a
// crossing. Each place feeds TouristAttraction structured data at prerender.
export const placeSchema = z.object({
  name: z.string().min(1),
  url: z.string().url(),
  country: z.enum(['US', 'MX']),
  region: z.string().min(1),
  // Coordinates only from an official source; leave both out otherwise.
  lat: z.number().min(-90).max(90).optional(),
  lng: z.number().min(-180).max(180).optional(),
});

// Required when any place is in Mexico: the U.S. State Department advisory for
// that state, as read on `checked`. The guide must also lead with it.
export const travelAdvisorySchema = z.object({
  state: z.string().min(1),
  level: z.number().int().min(1).max(4),
  checked: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  url: z.string().url().refine((u) => new URL(u).hostname === 'travel.state.gov', 'must be a travel.state.gov page'),
});

// Optional FAQ for FAQPage structured data. Each answer must also appear word
// for word in the post's visible text (checked by build-blog-index).
export const faqItemSchema = z.object({
  q: z.string().min(1).max(200),
  a: z.string().min(1).max(600),
});

// Visible text of an MDX body for the match: no bold or italic markers, no
// link targets, one space between words.
export function visibleText(body) {
  return String(body || '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\*\*|__/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalize(s) {
  return String(s || '').replace(/\s+/g, ' ').trim();
}

// Questions whose answer is missing from the visible body.
export function faqAnswersMissing(faq, body) {
  const text = visibleText(body);
  return (faq || []).filter((f) => !text.includes(normalize(f.a))).map((f) => f.q);
}

export const SOURCES = ['human', 'auto-a', 'auto-b', 'curated', 'daily-pilot', 'ai-editorial', 'mega-build'];

export const frontmatterSchema = z.object({
  title: z.string().min(1).max(80),
  description: z.string().min(80).max(180),
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  updated: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  author: z.string().min(1),
  pillar: z.enum(PILLARS),
  lang: z.enum(LANGS),
  tags: z.array(z.string()).max(6).optional().default([]),
  hero: z.string().optional(),
  ogImage: z.string().optional(),
  translationKey: z.string().optional(),
  relatedCrossings: z.array(z.string()).optional().default([]),
  officialSources: z.array(officialSourceSchema).optional().default([]),
  places: z.array(placeSchema).max(12).optional(),
  travelAdvisory: travelAdvisorySchema.optional(),
  faq: z.array(faqItemSchema).min(1).max(12).optional(),
  draft: z.boolean().optional().default(false),
  source: z.enum(SOURCES).optional().default('human'),
  editorialReceipt: z.string().regex(/^[a-z0-9-]+\.json$/).optional(),
  editorialFingerprint: z.string().regex(/^[a-f0-9]{64}$/).optional(),
  topicKey: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).optional(),
  evidenceReceipt: z.string().regex(/^[a-z0-9-]+\.json$/).optional(),
  evidenceFingerprint: z.string().regex(/^[a-f0-9]{64}$/).optional(),
  humanEdited: z.boolean().optional().default(true),
}).refine(
  (fm) => !(fm.places || []).some((p) => p.country === 'MX') || Boolean(fm.travelAdvisory),
  { message: 'A guide with a place in Mexico needs travelAdvisory (U.S. State Department, with the date checked).', path: ['travelAdvisory'] },
);
