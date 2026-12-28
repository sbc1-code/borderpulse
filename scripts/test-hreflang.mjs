import assert from 'node:assert/strict';
import { test } from 'node:test';
import { pageHreflangs, blogHreflangs } from '../src/lib/hreflang.js';

const base = 'https://borderpulse.com';
test('single URL routes point to themselves without inventing translations', () => {
  for (const route of ['/best-time/san-ysidro/', '/compare/san-ysidro-vs-otay-mesa/']) {
    assert.deepEqual(pageHreflangs(base + route), [{ lang: 'en', href: base + route }, { lang: 'x-default', href: base + route }]);
  }
});
test('crossing and cruce routes form reciprocal language pairs', () => {
  const expected = [
    { lang: 'en', href: base + '/crossing/san-ysidro/' },
    { lang: 'es', href: base + '/cruce/san-ysidro/' },
    { lang: 'x-default', href: base + '/crossing/san-ysidro/' },
  ];
  assert.deepEqual(pageHreflangs(base + '/crossing/san-ysidro/'), expected);
  assert.deepEqual(pageHreflangs(base + '/cruce/san-ysidro/', 'es'), expected);
});
test('only published EN/ES blog twins create reciprocal alternates', () => {
  const en = { slug: 'english', lang: 'en', translationKey: 'guide' };
  const es = { slug: 'espanol', lang: 'es', translationKey: 'guide' };
  const expected = [{ lang: 'en', href: base + '/blog/english/' }, { lang: 'es', href: base + '/blog/espanol/' }, { lang: 'x-default', href: base + '/blog/english/' }];
  assert.deepEqual(blogHreflangs(en, [en, es]), expected);
  assert.deepEqual(blogHreflangs(es, [en, es]), expected);
  for (const post of [en, es, { slug: 'unpaired', lang: 'es' }]) {
    assert.deepEqual(blogHreflangs(post, [post]), [{ lang: post.lang, href: `${base}/blog/${post.slug}/` }, { lang: 'x-default', href: `${base}/blog/${post.slug}/` }]);
  }
});
test('the home page and /es/ are one reciprocal language pair', () => {
  const expected = [
    { lang: 'en', href: base + '/' },
    { lang: 'es', href: base + '/es/' },
    { lang: 'x-default', href: base + '/' },
  ];
  assert.deepEqual(pageHreflangs(base + '/'), expected);
  assert.deepEqual(pageHreflangs(base + '/es/', 'es'), expected);
});
test('existing methodology, privacy, feature-your-business, widget, legal, city, and atlas twins remain reciprocal', () => {
  for (const [en, es] of [
    ['cities', 'ciudades'],
    ['methodology', 'metodologia'],
    ['privacy', 'privacidad'],
    ['feature-your-business', 'anunciate'],
    ['atlas', 'es/atlas'],
    ['widget', 'es/widget'],
    ['terms', 'terminos'],
    ['disclosures', 'avisos'],
    ['accessibility', 'accesibilidad'],
    ['city/juarez', 'ciudad/juarez'],
    ['city/tijuana', 'ciudad/tijuana'],
  ]) {
    assert.deepEqual(pageHreflangs(`${base}/${en}/`), pageHreflangs(`${base}/${es}/`, 'es'), `${en} <-> ${es}`);
    assert.equal(pageHreflangs(`${base}/${en}/`).length, 3, `${en} has 3 alternates`);
  }
});

test('SPA metadata replaces stale/duplicate hreflangs and preserves other alternate links', async () => {
  const { updatePageMeta, resetPageMeta } = await import('../src/lib/seo.js');
  const nodes = [];
  const create = (tag, attrs = {}) => {
    const node = {
      tag, attrs: { ...attrs },
      setAttribute(name, value) { this.attrs[name] = value; },
      getAttribute(name) { return this.attrs[name]; },
      remove() { nodes.splice(nodes.indexOf(this), 1); },
    };
    return node;
  };
  const matches = (node, selector) => node.tag === selector.split('[')[0] &&
    [...selector.matchAll(/\[([^=\]]+)(?:="([^"]*)")?\]/g)].every(([, key, value]) =>
      value === undefined ? key in node.attrs : node.attrs[key] === value);
  const previous = globalThis.document;
  globalThis.document = {
    documentElement: { lang: 'en' },
    head: { appendChild(node) { nodes.push(node); } },
    createElement: create,
    querySelector: (selector) => nodes.find((node) => matches(node, selector)),
    querySelectorAll: (selector) => nodes.filter((node) => matches(node, selector)),
  };
  const rss = create('link', { rel: 'alternate', type: 'application/rss+xml', href: base + '/rss.xml' });
  nodes.push(rss, create('link', { rel: 'alternate', hreflang: 'en', href: base + '/' }), create('link', { rel: 'alternate', hreflang: 'en', href: base + '/' }));
  const actual = () => nodes.filter((node) => 'hreflang' in node.attrs).map((node) => ({ lang: node.attrs.hreflang, href: node.attrs.href }));
  try {
    const canonical = base + '/crossing/san-ysidro/';
    const currentSchema = create('script', { 'data-route-canonical': canonical });
    const otherSchema = create('script', { 'data-route-canonical': base + '/blog/previous/' });
    const sharedSchema = create('script', { type: 'application/ld+json' });
    nodes.push(currentSchema, otherSchema, sharedSchema);
    updatePageMeta({ canonical });
    assert.ok(nodes.includes(currentSchema), 'same-route data updates retain the direct-entry schema');
    assert.ok(!nodes.includes(otherSchema), 'a previous route cannot keep its schema');
    assert.ok(nodes.includes(sharedSchema), 'shared schema is outside the route cleanup');
    assert.deepEqual(actual(), pageHreflangs(canonical));
    assert.ok(nodes.includes(rss));
    updatePageMeta({ title: 'Partial update' });
    assert.deepEqual(actual(), pageHreflangs(canonical));
    updatePageMeta({ canonical: base + '/blog/example/', hreflangs: [] });
    assert.ok(!nodes.includes(currentSchema), 'leaving the crossing removes its route schema');
    assert.deepEqual(actual(), []);
    document.documentElement.lang = 'es';
    resetPageMeta();
    assert.equal(document.documentElement.lang, 'es', 'metadata cleanup must preserve the language selected by its owner');
    assert.deepEqual(actual(), pageHreflangs(base + '/'));
    assert.ok(nodes.includes(rss));
    updatePageMeta({ title: 'New page', description: 'New description', ogTitle: 'New preview', ogDescription: 'Preview description', ogImage: base + '/og/new.png' });
    for (const [name, expected] of [['twitter:title', 'New preview'], ['twitter:description', 'Preview description'], ['twitter:image', base + '/og/new.png']]) {
      assert.equal(document.querySelector(`meta[name="${name}"]`).getAttribute('content'), expected);
    }
    resetPageMeta();
    assert.equal(document.querySelector('meta[name="twitter:image"]').getAttribute('content'), base + '/og-card.png');
    for (const lang of ['en', 'es']) {
      updatePageMeta({ canonical: `${base}/blog/content-${lang}/`, lang });
      assert.equal(document.documentElement.lang, lang, 'explicit content language must still take ownership');
      resetPageMeta();
      assert.equal(document.documentElement.lang, lang, 'cleanup must not overwrite the content owner');
    }
  } finally { globalThis.document = previous; }
});

// Spanish crossing pages only rank if Spanish pages point at them. Guides
// written in Spanish link /cruce/, every link uses the canonical slug (an
// alias such as el-paso-ysleta is a redirect, and on /cruce/ it was a 404),
// and blog components follow the post's language.
test('Spanish guides link Spanish crossing pages by canonical slug', async () => {
  const fs = await import('node:fs');
  const { buildSlugMap } = await import('../src/lib/slugs.js');
  const root = new URL('../', import.meta.url);
  const crossings = JSON.parse(fs.readFileSync(new URL('public/data/crossings.json', root), 'utf8')).crossings;
  const canonical = new Set(Object.values(buildSlugMap(crossings).portToSlug));
  const dir = new URL('src/content/blog/', root);
  let spanish = 0;
  for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.mdx'))) {
    const raw = fs.readFileSync(new URL(file, dir), 'utf8');
    const es = /^lang:\s*['"]?es\b/m.test(raw);
    if (es) spanish++;
    const links = [...raw.matchAll(/\]\(\/(crossing|cruce)\/([^/)]+)\//g)].map((m) => [m[1], m[2]]);
    const waitItems = [...raw.matchAll(/<CrossingWaitLinks[\s\S]*?\/>/g)]
      .flatMap((m) => [...m[0].matchAll(/\[\s*["']([a-z0-9-]+)["']\s*,/g)].map((x) => [es ? 'cruce' : 'crossing', x[1]]));
    for (const [base, slug] of [...links, ...waitItems]) {
      assert.ok(canonical.has(slug), `${file}: /${base}/${slug}/ is not a canonical crossing slug`);
      if (es) assert.equal(base, 'cruce', `${file}: Spanish guide links the English page /crossing/${slug}/`);
    }
  }
  assert.ok(spanish > 20, 'expected the Spanish guides to be read');
  for (const file of ['CrossingRankings.jsx', 'MdxComponents.jsx']) {
    const source = fs.readFileSync(new URL(`src/components/blog/${file}`, root), 'utf8');
    assert.doesNotMatch(source, /to=\{`\/crossing\//, `${file} hardcodes /crossing/ inside Spanish posts`);
    assert.match(source, /'cruce' : 'crossing'/, `${file} picks the crossing route by language`);
  }
  const daily = fs.readFileSync(new URL('scripts/lib/daily-blog.mjs', root), 'utf8');
  assert.match(daily, /Consulta el reporte actual de CBP en BorderPulse\]\(https:\/\/borderpulse\.com\/cruce\//);
});

test('crossing snapshots link their language twin, and Spanish ones the Spanish home', async () => {
  const { snapshotHtml } = await import('./lib/crossing-snapshot-html.mjs');
  const crossing = { port_number: '535503', name: 'Brownsville - Los Indios', hours: '6 am-10 pm', lanes: {} };
  const slugs = { '535503': 'brownsville-los-indios' };
  const hrefs = (html) => [...html.matchAll(/href="([^"]+)"/g)].map((m) => m[1]).filter((h) => h.startsWith('/'));
  const en = hrefs(snapshotHtml([crossing], slugs, '2026-12-04T00:00:00Z', true));
  const es = hrefs(snapshotHtml([crossing], slugs, '2026-12-04T00:00:00Z', true, { lang: 'es' }));
  assert.ok(en.includes('/cruce/brownsville-los-indios/'), 'English crossing page links its Spanish twin');
  assert.ok(es.includes('/crossing/brownsville-los-indios/'), 'Spanish crossing page links its English twin');
  assert.ok(es.includes('/es/'), 'Spanish crossing page links the Spanish home');
  assert.ok(!es.includes('/'), 'Spanish crossing page no longer sends its home link to the English home');
  assert.ok(es.includes('/metodologia/') && !es.includes('/methodology/'));
});
