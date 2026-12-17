import react from '@vitejs/plugin-react';
import mdx from '@mdx-js/rollup';
import remarkFrontmatter from 'remark-frontmatter';
import remarkGfm from 'remark-gfm';
import remarkMdxFrontmatter from './scripts/remark-mdx-frontmatter-local.mjs';
import { defineConfig } from 'vite';
import path from 'node:path';
import fs from 'node:fs';
import matter from 'gray-matter';

// Guide metadata without the guide bodies. The blog index and each guide's
// header need titles, dates and translation pairs for all guides; the bodies
// load one at a time (see src/lib/blog-runtime.js). Reading the frontmatter
// here keeps both from importing every compiled guide into one chunk.
const BLOG_INDEX_FIELDS = [
  'title', 'description', 'slug', 'date', 'updated', 'lang', 'pillar', 'author', 'translationKey',
  'hero', 'ogImage', 'relatedCard', 'inArticleAd', 'draft', 'tags',
];

function blogIndexPlugin() {
  const id = 'virtual:blog-index';
  const resolved = `\0${id}`;
  const dir = path.resolve(__dirname, 'src/content/blog');
  return {
    name: 'borderpulse-blog-index',
    resolveId(source) {
      return source === id ? resolved : null;
    },
    load(loaded) {
      if (loaded !== resolved) return null;
      const posts = fs.readdirSync(dir).filter((file) => file.endsWith('.mdx')).sort().map((file) => {
        const full = path.join(dir, file);
        this.addWatchFile(full);
        const data = matter(fs.readFileSync(full, 'utf8')).data || {};
        // Only what the index and a guide's header read. Sources, receipts
        // and fingerprints stay in the guide's own chunk.
        const frontmatter = Object.fromEntries(BLOG_INDEX_FIELDS.filter((key) => data[key] !== undefined).map((key) => [key, data[key]]));
        // build-blog-index verifies that each slug is its filename. Decode
        // conventional paths in the client instead of sending 3 copies.
        frontmatter.slug ||= file.replace(/\.mdx$/, '');
        if (frontmatter.hero === `/og/blog/${frontmatter.slug}.png`) delete frontmatter.hero;
        else frontmatter.hero ??= null;
        return frontmatter;
      });
      return `export default ${JSON.stringify(posts)};`;
    },
  };
}

export default defineConfig({
  plugins: [
    blogIndexPlugin(),
    {
      enforce: 'pre',
      ...mdx({
        remarkPlugins: [
          remarkFrontmatter,
          remarkGfm,
          remarkMdxFrontmatter,
        ],
        providerImportSource: '@mdx-js/react',
      }),
    },
    react({ include: /\.(jsx|js|mdx|md|tsx|ts)$/ }),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
  },
  build: {
    rollupOptions: {
      output: {
        // One long-lived chunk for the framework, nothing else by hand.
        // The old map listed every Radix package and recharts by name, which
        // forced all of them (unused ones too) into two chunks that the entry
        // imported, so every page downloaded 176 KB gzip it never ran.
        manualChunks(id) {
          if (/node_modules\/(react|react-dom|scheduler|react-router|react-router-dom|@mdx-js\/react)\//.test(id)) return 'react-vendor';
          return undefined;
        },
      },
    },
  },
});
