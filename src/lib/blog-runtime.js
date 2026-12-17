import authors from '@/content/authors.json';
import index from 'virtual:blog-index';
import { lazyWithRetry } from '@/lib/lazyWithRetry';

// One chunk per guide, loaded when that guide is opened. The eager glob this
// replaced compiled all guides into a single 232 KB (gzip) chunk that every
// guide page and the blog index downloaded before showing anything.
const loaders = import.meta.glob('/src/content/blog/*.mdx');
const bodies = new Map();

const posts = index
  .filter(fm => !fm.draft)
  .map(({ slug, hero = `/og/blog/${slug}.png`, ...fields }) => ({
    slug, file: `/src/content/blog/${slug}.mdx`, frontmatter: { ...fields, slug, hero },
  }))
  .sort((a, b) => (b.frontmatter.date || '').localeCompare(a.frontmatter.date || ''));

// The guide body as a lazy component. Render it inside <Suspense>.
export function postBody(slug) {
  const post = posts.find((p) => p.slug === slug);
  if (!post || !loaders[post.file]) return null;
  if (!bodies.has(slug)) bodies.set(slug, lazyWithRetry(loaders[post.file]));
  return bodies.get(slug);
}

export function listPosts({ lang = 'en' } = {}) {
  return posts.filter((p) => p.frontmatter.lang === lang);
}

export function getPost(slug) {
  return posts.find((p) => p.slug === slug) || null;
}

export function getAuthor(id) {
  return authors[id] || { id, name: id };
}

const PILLAR_LABELS = {
  en: {
    'data-analysis': 'Data',
    'crossing-guides': 'Crossing guides',
    'policy-programs': 'Programs',
    'traveler-tips': 'Traveler tips',
  },
  es: {
    'data-analysis': 'Datos',
    'crossing-guides': 'Guías de cruce',
    'policy-programs': 'Programas',
    'traveler-tips': 'Consejos de viaje',
  },
};

export function pillarLabel(pillar, lang = 'en') {
  const dict = PILLAR_LABELS[lang] || PILLAR_LABELS.en;
  return dict[pillar] || pillar;
}
