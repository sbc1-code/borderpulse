import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import matter from 'gray-matter';
import { mdxBodyToHtml } from './lib/mdx-to-html.mjs';
import { clinicPages } from '../src/lib/clinicPages.js';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import EditorialArticle from '../src/components/blog/EditorialArticle.js';
import { availableLaneWait, hasPedestrianLane } from '../src/lib/crossingAvailability.js';
import { COMPARE_PAIRS, comparePairsFor } from '../src/lib/comparePairs.js';
import { pageHreflangs, blogHreflangs } from '../src/lib/hreflang.js';
import { placesJsonLd } from '../src/lib/destinationGuides.js';
import { blogFaqJsonLd } from '../src/lib/blogFaq.js';
import { snapshotHtml, snapshotDocument, injectSnapshot, refreshableSnapshot } from './lib/crossing-snapshot-html.mjs';
import { snapshotStamp } from '../src/lib/postedHours.js';
import { getPortTimezone } from '../src/components/utils/crossingMeta.js';
import { addRoutePreloads } from './lib/route-preload-tags.mjs';
import { REPORT_CITIES, cityReportMeta } from '../src/lib/cityReports.js';
import { reportCityForSlug } from '../src/lib/reportCities.js';
import { planLinks } from '../src/lib/planLinks.js';
import { guideCityLinks, relatedGuides } from '../src/lib/relatedGuides.js';
import { bridgeCameraGuide } from '../src/lib/cityShortcuts.js';
import { waitComparison } from '../src/lib/crossingDirectory.js';
import { bestTimeDescription, bestTimeTitle } from '../src/lib/bestTimeMeta.js';
import { compareTitle, walkOrDriveTitle, compareDescription, walkOrDriveDescription } from '../src/lib/detailTitles.js';
import { planningLinks } from '../src/lib/planningLinks.js';
import { SPANISH_HOME } from '../src/lib/homeMeta.js';
import { ABOUT_META, ATLAS_META, bestTimeIndexMeta } from '../src/lib/pageMeta.js';
import { CITIES_META, CITIES_PATHS, citiesIndexRows } from '../src/lib/citiesIndex.js';
import { aboutContent } from '../src/lib/aboutContent.js';
import { bestTimeTableHtml } from './lib/best-time-html.mjs';
import { blogPostTitle } from '../src/lib/searchSnippet.js';
import { crossingSearchDescription, crossingSearchHeading, crossingSearchName, crossingSearchTitle } from '../src/lib/crossingSeo.js';
import { cameraSourceFor } from '../src/lib/cameras.js';
import { crossingFaq, crossingFaqJsonLd } from '../src/lib/crossingFaq.js';
import { googlePrivacyNotice } from '../src/lib/googlePrivacyNotice.js';
import { privacyParagraphs, privacyRightsSections, PRIVACY_UPDATED } from '../src/lib/privacyParagraphs.js';
import { LEGAL_ROUTES, legalPage } from '../src/lib/legalPages.js';
import { CONSOLE_PATH } from '../src/lib/crossingConsole.js';
import { laneFlipEntries } from '../src/lib/laneFlips.js';
import { archiveCaveat, eligibilityNote, historyNotice, checkNote, detailDescription, detailTitle, indexDescription, indexTitle, laneLabel } from '../src/lib/laneFlipCopy.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');

const BASE = 'https://borderpulse.com';

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function renderCrossingHead(crossing, slug, aggregate, lang = 'en', { fetchedAt = null, pages = null } = {}) {
  // Title pattern matches what wins these SERPs: keyword-first, "today"/live
  // freshness signal, current year. Brand goes last where truncation is cheap.
  const es = lang === 'es';
  const title = crossingSearchTitle(crossing, es ? 'es' : 'en', cameraSourceFor(crossing.port_number)?.kind);
  const desc = crossingSearchDescription(crossing, es ? 'es' : 'en', { bestHour: aggregate?.overall_best_hour ?? null, hasCameras: Boolean(cameraSourceFor(crossing.port_number)?.kind) });
  const canonical = `${BASE}/${es ? 'cruce' : 'crossing'}/${slug}/`;
  const ogImage = es ? `${BASE}/og/cruce/${slug}.png` : `${BASE}/og/${slug}.png`;

  const place = {
    '@context': 'https://schema.org',
    '@type': 'Place',
    name: crossing.name,
    description: desc,
    url: canonical,
    address: {
      '@type': 'PostalAddress',
      addressRegion: crossing.state,
      addressCountry: 'US',
    },
  };

  // Same questions and words as the visible FAQ on the page (src/lib/crossingFaq.js),
  // answered from this build's CBP snapshot.
  const faq = crossingFaqJsonLd(crossingFaq(crossing, { lang: es ? 'es' : 'en', slug, aggregate, fetchedAt, pages }));

  const breadcrumb = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'BorderPulse', item: es ? `${BASE}/es/` : `${BASE}/` },
      { '@type': 'ListItem', position: 2, name: crossing.name, item: canonical },
    ],
  };

  return {
    lang: es ? 'es' : 'en',
    title,
    desc,
    canonical,
    ogImage,
    jsonLd: [place, faq, breadcrumb],
  };
}

function renderBlogIndexHead(posts) {
  const title = 'BorderPulse Blog | Crossing data, guides, and program explainers';
  const desc = 'Data-driven guides to crossing the U.S.-Mexico border. Hour by hour patterns, neutral program explainers, and trip planning. Every program rule links to the official source.';
  const canonical = `${BASE}/blog/`;
  const ogImage = `${BASE}/og-card.png`;

  const breadcrumb = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'BorderPulse', item: BASE + '/' },
      { '@type': 'ListItem', position: 2, name: 'Blog', item: canonical },
    ],
  };

  const blogJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Blog',
    name: 'BorderPulse Blog',
    url: canonical,
    description: desc,
    blogPost: posts.slice(0, 20).map((p) => ({
      '@type': 'BlogPosting',
      headline: p.title,
      url: `${BASE}/blog/${p.slug}/`,
      datePublished: p.date,
      dateModified: p.updated || p.date,
    })),
  };

  return {
    title,
    desc,
    canonical,
    ogImage,
    jsonLd: [blogJsonLd, breadcrumb],
  };
}

function renderBlogPostHead(post, author, allPosts) {
  const title = blogPostTitle(post.title);
  const desc = post.description;
  const canonical = `${BASE}/blog/${post.slug}/`;
  const ogImage = post.ogImage || `${BASE}/og/blog/${post.slug}.png`;
  const datePublished = `${post.date}T12:00:00Z`;
  const dateModified = `${post.updated || post.date}T12:00:00Z`;

  const hreflangs = blogHreflangs(post, allPosts || []);

  const blogPosting = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description: desc,
    url: canonical,
    mainEntityOfPage: canonical,
    datePublished,
    dateModified,
    author: {
      '@type': author?.type || 'Person',
      name: author?.name || post.author,
      url: author?.url,
    },
    publisher: {
      '@type': 'Organization',
      name: 'BorderPulse',
      url: BASE,
      logo: { '@type': 'ImageObject', url: `${BASE}/icons/icon-512.png`, width: 512, height: 512 },
    },
    image: [ogImage],
    inLanguage: post.lang === 'es' ? 'es-MX' : 'en-US',
    keywords: (post.tags || []).join(', '),
  };

  const breadcrumb = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'BorderPulse', item: BASE + '/' },
      { '@type': 'ListItem', position: 2, name: 'Blog', item: `${BASE}/blog/` },
      { '@type': 'ListItem', position: 3, name: post.title, item: canonical },
    ],
  };

  const jsonLd = [blogPosting, breadcrumb];

  if (post.officialSources && post.officialSources.length) {
    jsonLd.push({
      '@context': 'https://schema.org',
      '@type': 'CreativeWork',
      name: post.title,
      url: canonical,
      isBasedOn: post.officialSources.map((s) => ({
        '@type': 'WebPage',
        name: s.label,
        url: s.url,
      })),
    });
  }

  const places = placesJsonLd(post, canonical);
  if (places) jsonLd.push(places);

  const faq = blogFaqJsonLd(post, canonical);
  if (faq) jsonLd.push(faq);

  return {
    lang: post.lang === 'es' ? 'es' : 'en',
    title,
    desc,
    canonical,
    ogImage,
    jsonLd,
    hreflangs,
    articleMeta: {
      publishedTime: datePublished,
      modifiedTime: dateModified,
      author: author?.name || post.author,
      tags: post.tags || [],
    },
  };
}

function rewriteIndex(indexHtml, head) {
  let html = indexHtml;

  if (head.lang) {
    html = html.replace(/<html\b[^>]*\blang=["'][^"']*["'][^>]*>/i, (tag) =>
      tag.replace(/\blang=["'][^"']*["']/i, `lang="${esc(head.lang)}"`),
    );
  }

  html = html.replace(/<title>[^<]*<\/title>/i, `<title>${esc(head.title)}</title>`);

  if (/<meta\s+name=["']description["'][^>]*>/i.test(html)) {
    html = html.replace(
      /<meta\s+name=["']description["'][^>]*>/i,
      `<meta name="description" content="${esc(head.desc)}" />`,
    );
  } else {
    html = html.replace(
      /<\/head>/i,
      `  <meta name="description" content="${esc(head.desc)}" />\n  </head>`,
    );
  }

  if (/<link\s+rel=["']canonical["'][^>]*>/i.test(html)) {
    html = html.replace(
      /<link\s+rel=["']canonical["'][^>]*>/i,
      `<link rel="canonical" href="${esc(head.canonical)}" />`,
    );
  } else {
    html = html.replace(
      /<\/head>/i,
      `  <link rel="canonical" href="${esc(head.canonical)}" />\n  </head>`,
    );
  }

  const og = [
    ['og:title', head.title],
    ['og:description', head.desc],
    ['og:url', head.canonical],
    ['og:image', head.ogImage],
    ['twitter:title', head.title],
    ['twitter:description', head.desc],
    ['twitter:image', head.ogImage],
  ];
  for (const [prop, val] of og) {
    const propAttr = prop.startsWith('twitter:') ? 'name' : 'property';
    const re = new RegExp(`<meta\\s+${propAttr}=["']${prop}["'][^>]*>`, 'i');
    if (re.test(html)) {
      html = html.replace(re, `<meta ${propAttr}="${prop}" content="${esc(val)}" />`);
    } else {
      html = html.replace(
        /<\/head>/i,
        `  <meta ${propAttr}="${prop}" content="${esc(val)}" />\n  </head>`,
      );
    }
  }

  if (head.articleMeta) {
    const am = head.articleMeta;
    const tags = ['<meta property="og:type" content="article" />'];
    tags.push(`<meta property="article:published_time" content="${esc(am.publishedTime)}" />`);
    tags.push(`<meta property="article:modified_time" content="${esc(am.modifiedTime)}" />`);
    if (am.author) tags.push(`<meta property="article:author" content="${esc(am.author)}" />`);
    for (const t of am.tags) tags.push(`<meta property="article:tag" content="${esc(t)}" />`);
    html = html.replace(
      /<meta\s+property=["']og:type["'][^>]*>/i,
      tags.join('\n  '),
    );
    if (!/<meta\s+property=["']article:published_time["']/i.test(html)) {
      html = html.replace(/<\/head>/i, `  ${tags.join('\n  ')}\n  </head>`);
    }
  }

  if (head.lang === 'es') {
    html = html
      .replace(/<meta\s+property=["']og:locale["'][^>]*>/i, '<meta property="og:locale" content="es_MX" />')
      .replace(/<meta\s+property=["']og:locale:alternate["'][^>]*>/i, '<meta property="og:locale:alternate" content="en_US" />');
  }

  // Always replace shell alternates, including routes without translated URLs.
  html = html.replace(/\s*<link\b(?=[^>]*\brel=["']alternate["'])(?=[^>]*\bhreflang=)[^>]*>/gi, '');
  const hreflangTags = (head.hreflangs ?? pageHreflangs(head.canonical, head.lang || 'en'))
    .map((h) => `  <link rel="alternate" hreflang="${esc(h.lang)}" href="${esc(h.href)}" />`)
    .join('\n');
  html = html.replace(/<\/head>/i, `${hreflangTags}\n  </head>`);

  // Escape any literal "</script" inside the JSON body so a value like
  // "</script><script>alert(1)</script>" can't break out of the
  // application/ld+json container.
  const jsonLdTags = head.jsonLd
    .map((obj) => {
      const body = JSON.stringify(obj).replace(/<\/script/gi, '<\\/script');
      return `  <script type="application/ld+json" data-route-canonical="${esc(head.canonical)}">${body}</script>`;
    })
    .join('\n');
  html = html.replace(/<\/head>/i, `${jsonLdTags}\n  </head>`);

  return html;
}

function renderBestTimeHead(crossing, slug, aggregate) {
  const title = bestTimeTitle(crossing.name);
  const desc = bestTimeDescription(crossing.name, aggregate);
  const canonical = `${BASE}/best-time/${slug}/`;
  // Per-best-time OG cards live under /og/best-time/<slug>.png.
  // Falls back to per-crossing card if the new generator hasn't run yet.
  const ogImage = `${BASE}/og/best-time/${slug}.png`;

  const place = {
    '@context': 'https://schema.org',
    '@type': 'Place',
    name: crossing.name,
    description: desc,
    url: canonical,
    address: {
      '@type': 'PostalAddress',
      addressRegion: crossing.state,
      addressCountry: 'US',
    },
  };

  const breadcrumb = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'BorderPulse', item: BASE + '/' },
      { '@type': 'ListItem', position: 2, name: crossing.name, item: `${BASE}/crossing/${slug}/` },
      { '@type': 'ListItem', position: 3, name: 'Best time to cross', item: canonical },
    ],
  };

  return { title, desc, canonical, ogImage, jsonLd: [place, breadcrumb] };
}

function renderEmbedHead(crossing, slug) {
  const title = `${crossing.name} wait time | BorderPulse`;
  const desc = `Reported wait time at ${crossing.name}, refreshed regularly.`;
  // Canonical points to the full crossing page so search engines consolidate
  // any accidental indexing on the canonical URL.
  const canonical = `${BASE}/crossing/${slug}/`;
  const ogImage = `${BASE}/og/${slug}.png`;
  return { title, desc, canonical, ogImage, jsonLd: [] };
}

function applyNoindex(html) {
  if (/<meta\s+name=["']robots["'][^>]*>/i.test(html)) {
    return html.replace(
      /<meta\s+name=["']robots["'][^>]*>/i,
      '<meta name="robots" content="noindex, follow" />',
    );
  }
  return html.replace(
    /<\/head>/i,
    '  <meta name="robots" content="noindex, follow" />\n  </head>',
  );
}

function renderRedirectPage(targetUrl, reportLabel = null) {
  // Keep navigation same-origin so aliases are testable in preview and do not
  // make an unnecessary cross-origin round trip in production. Canonical SEO
  // signals stay absolute.
  const target = new URL(targetUrl);
  const localTarget = `${target.pathname}${target.search}${target.hash}`;
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="robots" content="noindex, follow" />
    <meta http-equiv="refresh" content="0; url=${esc(localTarget)}" />
    <link rel="canonical" href="${esc(targetUrl)}" />
    <title>Redirecting | BorderPulse</title>
    <script>window.location.replace(${JSON.stringify(localTarget)} + window.location.search + window.location.hash);</script>
  </head>
  <body>
    <p>Redirecting to <a href="${esc(reportLabel ? localTarget : targetUrl)}">${esc(reportLabel || targetUrl)}</a>.</p>
  </body>
</html>
`;
}

// Link text names the crossing the way its page heading does, so the links
// pointing at a crossing page carry the words people search for it.
function injectCrawlableLinks(html, crossings, portToSlug, posts) {
  const crossingLinks = crossings
    .flatMap((c) => {
      const slug = portToSlug[c.port_number];
      if (!slug) return [];
      const en = crossingSearchHeading(c, 'en');
      const es = crossingSearchHeading(c, 'es');
      return [
        `    <li><a href="/crossing/${slug}/">${esc(en)}</a></li>`,
        `    <li><a href="/cruce/${slug}/">${esc(es)}</a></li>`,
      ];
    })
    .join('\n');

  const postLinks = posts
    .map((p) => `    <li><a href="/blog/${p.slug}/">${esc(p.title)}</a></li>`)
    .join('\n');

  const block = `
<nav aria-label="All border crossings" aria-hidden="true" inert style="position:absolute;left:-9999px;top:auto;width:1px;height:1px;overflow:hidden">
  <h2>All U.S. border crossings</h2>
  <ul>
${crossingLinks}
  </ul>
${postLinks ? `  <h2>BorderPulse Blog</h2>\n  <ul>\n${postLinks}\n  </ul>` : ''}
</nav>
`;

  return html.replace(/<\/body>/i, `${block}\n  </body>`);
}

// Keep these links outside the baked report. With JS off, that report is
// replaced by an iframe, but the navigation should still work in the parent.
function homeNavigation(lang, hasPosts) {
  const es = lang === 'es';
  const cities = REPORT_CITIES.map(city => {
    const names = waitComparison(city.id, lang);
    const title = cityReportMeta(city, lang).h1;
    return [`/${es ? 'ciudad' : 'city'}/${city.id}/`, names ? `${title} (${names})` : title];
  });
  const cameras = hasPosts ? REPORT_CITIES.map(city => bridgeCameraGuide(city.id, lang))
    .filter(Boolean).map(guide => [guide.href, guide.label]) : [];
  const tools = [
    [es ? '/ciudades/' : '/cities/', es ? 'Todas las ciudades' : 'All cities'],
    ['/best-time/', es ? 'Mejor hora para cruzar' : 'Best time to cross'],
    ['/lane-flip/', es ? 'Comparar carriles' : 'Compare lanes'],
    [es ? '/es/atlas/' : '/atlas/', es ? 'Atlas de cruces' : 'Crossing atlas'],
    [es ? '/es/widget/' : '/widget/', es ? 'Widget de esperas' : 'Wait time widget'],
    ...(hasPosts ? [['/blog/', es ? 'Guías para cruzar' : 'Border crossing guides']] : []),
    ['/about/', es ? 'Acerca de BorderPulse' : 'About BorderPulse'],
    [es ? '/privacidad/' : '/privacy/', es ? 'Privacidad' : 'Privacy'],
    [es ? '/privacidad/#health-data' : '/privacy/#health-data', es ? 'Privacidad de datos de salud' : 'Consumer health data privacy'],
    [es ? '/accesibilidad/' : '/accessibility/', es ? 'Accesibilidad' : 'Accessibility'],
  ];
  const list = items => items.map(([href, label]) =>
    `<li><a style="display:inline-block;padding:10px 0" href="${esc(href)}">${esc(label)}</a></li>`).join('');
  return `<nav data-prerender="home-navigation" aria-label="${es ? 'Explorar BorderPulse' : 'Explore BorderPulse'}" style="max-width:1100px;margin:0 auto;padding:24px;font-family:system-ui,sans-serif">
    <h2>${es ? 'Esperas por ciudad' : 'Wait times by city'}</h2><ul>${list(cities)}</ul>
    ${cameras.length ? `<h2>${es ? 'Cámaras de puentes' : 'Bridge cameras'}</h2><ul>${list(cameras)}</ul>` : ''}
    <h2>${es ? 'Herramientas e información' : 'Tools and information'}</h2><ul>${list(tools)}</ul>
  </nav>`;
}

function waitSnapshotNote(fetchedAt, crossing) {
  const stamp = snapshotStamp(fetchedAt, 'en', getPortTimezone(crossing));
  return stamp
    ? `<p>CBP snapshot checked <time datetime="${esc(fetchedAt)}">${esc(stamp)}</time>. Waits may have changed since then.</p>`
    : '<p>CBP snapshot time unavailable. Waits may have changed.</p>';
}

// The links the guide page shows under its text: the other-language version,
// the wait report for its city, and related guides.
function guideLinksHtml(post, posts) {
  const es = post.lang === 'es';
  const twin = post.translationKey && posts.find(p => p.translationKey === post.translationKey && p.lang !== post.lang);
  const items = [
    ...(twin ? [[`/blog/${twin.slug}/`, es ? `English: ${twin.title}` : `Español: ${twin.title}`]] : []),
    ...guideCityLinks(post).map(link => [link.href, link.label]),
    ...relatedGuides(post, posts).map(p => [`/blog/${p.slug}/`, p.title]),
  ];
  return items.length
    ? `<nav aria-label="${es ? 'Guías relacionadas' : 'Related guides'}"><h2>${es ? 'Guías relacionadas' : 'Related guides'}</h2><ul>${items.map(([href, label]) => `<li><a href="${esc(href)}">${esc(label)}</a></li>`).join('')}</ul></nav>`
    : '';
}

// Build an offscreen <article> snapshot of a blog post for crawler discovery.
// Mirrors the visually-hidden pattern used for the homepage nav so the SPA
// hydration target (#root) renders the canonical, visible version.
function renderBlogPostBody(post, author, posts) {
  const mdxPath = path.resolve(root, 'src/content/blog', `${post.slug}.mdx`);
  if (!fs.existsSync(mdxPath)) return '';
  let bodyHtml;
  try {
    const raw = fs.readFileSync(mdxPath, 'utf8');
    const { content, data } = matter(raw);
    bodyHtml = data.source === 'ai-editorial'
      ? renderToStaticMarkup(createElement(EditorialArticle, { article: data.editorialArticle }))
      : mdxBodyToHtml(content);
  } catch (e) {
    console.warn(`[prerender] failed to render body for ${post.slug}:`, e.message);
    return '';
  }

  const lang = post.lang === 'es' ? 'es' : 'en';
  const authorName = author?.name || post.author || '';
  const byline = authorName ? `<p>${esc(authorName)} · ${esc(post.date)}</p>` : '';
  return `
<article data-prerender="blog-post" lang="${lang}" aria-hidden="true" inert style="position:absolute;left:-9999px;top:auto;width:1px;height:1px;overflow:hidden">
  <header>
    <h1>${esc(post.title)}</h1>
    <p>${esc(post.description || '')}</p>
    ${byline}
  </header>
  ${bodyHtml}
  ${guideLinksHtml(post, posts)}
</article>
`;
}

function injectBlogBody(html, articleHtml) {
  if (!articleHtml) return html;
  return html.replace(/<\/body>/i, `${articleHtml}\n  </body>`);
}

function readBlogPosts() {
  const indexPath = path.resolve(root, 'public/data/blog/index.json');
  if (!fs.existsSync(indexPath)) return [];
  try {
    const doc = JSON.parse(fs.readFileSync(indexPath, 'utf8'));
    return doc.posts || [];
  } catch {
    return [];
  }
}

function readAuthors() {
  const p = path.resolve(root, 'src/content/authors.json');
  if (!fs.existsSync(p)) return {};
  try {
    return JSON.parse(fs.readFileSync(p, 'utf8'));
  } catch {
    return {};
  }
}

async function main() {
  const distDir = path.resolve(root, 'dist');
  const indexPath = path.resolve(distDir, 'index.html');
  if (!fs.existsSync(indexPath)) {
    console.error('[prerender] dist/index.html not found, run vite build first');
    process.exit(1);
  }

  const originalIndex = fs.readFileSync(indexPath, 'utf8');

  const slugs = await import(path.resolve(root, 'src/lib/slugs.js'));
  const dataPath = path.resolve(root, 'public/data/crossings.json');
  const doc = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
  const crossings = doc.crossings || [];
  const { portToSlug } = slugs.buildSlugMap(crossings);

  const posts = readBlogPosts();
  const authors = readAuthors();

  const homeJsonLd = (lang) => {
    const es = lang === 'es';
    const url = es ? `${BASE}/es/` : `${BASE}/`;
    return [
      {
        '@context': 'https://schema.org',
        '@type': 'WebApplication',
        name: 'BorderPulse',
        alternateName: 'Border Pulse',
        url,
        description: es
          ? 'Tiempos de espera reportados en garitas y puentes de la frontera EE.UU.-México. Datos oficiales de CBP hacia Estados Unidos.'
          : 'Reported northbound US-Mexico border crossing waits. Official CBP data, refreshed regularly.',
        applicationCategory: 'TravelApplication',
        operatingSystem: 'Web',
        inLanguage: es ? ['es-MX', 'en-US'] : ['en-US', 'es-MX'],
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
        isAccessibleForFree: true,
      },
      {
        '@context': 'https://schema.org',
        '@type': 'Dataset',
        name: es ? 'Tiempos de espera en la frontera EE.UU.-México' : 'US-Mexico Border Crossing Wait Times',
        description: es
          ? 'Reportes oficiales de CBP para carriles de autos, peatones y carga hacia EE.UU. en 42 cruces fronterizos. La cobertura y reloj de reporte varían por carril.'
          : 'Available CBP reports for northbound passenger, pedestrian and commercial lanes at US-Mexico border crossings. Lane coverage and report clocks vary.',
        url,
        creator: { '@type': 'Organization', name: 'U.S. Customs and Border Protection', url: 'https://bwt.cbp.gov/' },
        publisher: { '@id': `${BASE}/#org` },
        license: 'https://www.usa.gov/government-works',
        spatialCoverage: 'United States-Mexico border (California, Arizona, New Mexico, Texas)',
        temporalCoverage: '2026-04/..',
        keywords: es
          ? ['tiempos de espera frontera', 'CBP', 'garitas', 'puentes internacionales', 'SENTRI', 'Ready Lane']
          : ['border wait times', 'CBP', 'US Mexico border', 'port of entry', 'SENTRI', 'Ready Lane'],
      },
    ];
  };

  const indexWithLinks = injectCrawlableLinks(originalIndex, crossings, portToSlug, posts);
  const enHomeJsonLd = homeJsonLd('en')
    .map((obj) => `  <script type="application/ld+json" data-route-canonical="${BASE}/">${JSON.stringify(obj).replace(/<\/script/gi, '<\\/script')}</script>`)
    .join('\n');
  const enHomeIndex = indexWithLinks.replace(/<\/head>/i, `${enHomeJsonLd}\n  </head>`);
  const homeBody = lang => refreshableSnapshot(
    snapshotHtml(crossings, portToSlug, doc.fetched_at, false, { lang }), lang,
  ) + homeNavigation(lang, posts.length > 0);
  fs.writeFileSync(indexPath, injectSnapshot(enHomeIndex, homeBody('en')));

  const esCanonical = `${BASE}/es/`;
  const esHead = {
    lang: 'es',
    title: SPANISH_HOME.title,
    desc: SPANISH_HOME.description,
    canonical: esCanonical,
    ogImage: `${BASE}/og/es-home.png`,
    jsonLd: homeJsonLd('es'),
  };
  const esHtml = injectSnapshot(
    rewriteIndex(indexWithLinks, esHead),
    homeBody('es'),
  );
  const esDir = path.resolve(distDir, 'es');
  fs.mkdirSync(esDir, { recursive: true });
  fs.writeFileSync(path.resolve(esDir, 'index.html'), esHtml);

  // Pages and local previews serve these files. Vercel rewrites the same
  // paths to the cached CBP function, so a production build leaves them out
  // and the published table is not frozen to this build.
  if (process.env.VITE_PUBLIC_CBP_API !== 'true') {
    fs.mkdirSync(path.resolve(distDir, 'snapshot', 'es'), { recursive: true });
    fs.writeFileSync(path.resolve(distDir, 'snapshot', 'index.html'), snapshotDocument(doc, { lang: 'en', framed: true }));
    fs.writeFileSync(path.resolve(distDir, 'snapshot', 'es', 'index.html'), snapshotDocument(doc, { lang: 'es', framed: true }));
  }

  const aggregatesDir = path.resolve(root, 'public/data/aggregates');
  const pages = new Set(Object.values(portToSlug));
  // Same links the crossing page shows: its plan section, its typical week, and
  // the comparisons and other crossings of the same city.
  const nameBySlug = Object.fromEntries(crossings.map(x => [portToSlug[x.port_number], x]));
  const crossingLinks = (c, slug, lang) => {
    const es = lang === 'es';
    const others = (reportCityForSlug(slug)?.crossings || []).filter(([other]) => other !== slug && nameBySlug[other]);
    return [
      { to: `/best-time/${slug}/`, title: es ? `Mejor hora para cruzar: ${crossingSearchName(c, 'es')}` : `Best time to cross: ${crossingSearchName(c, 'en')}` },
      ...others.map(([other]) => ({ to: `/${es ? 'cruce' : 'crossing'}/${other}/`, title: crossingSearchHeading(nameBySlug[other], lang) })),
      ...comparePairsFor(slug).filter(({ otherSlug }) => nameBySlug[otherSlug]).map(({ otherSlug, path: to }) => ({
        to, title: es ? `Compara con ${nameBySlug[otherSlug].name}` : `Compare with ${nameBySlug[otherSlug].name}`,
      })),
      ...planLinks(c, slug, lang),
    ];
  };
  let crossingCount = 0;
  let spanishCrossingCount = 0;
  for (const c of crossings) {
    const slug = portToSlug[c.port_number];
    if (!slug) continue;
    let aggregate = null;
    const aggPath = path.resolve(aggregatesDir, `${slug}.json`);
    if (fs.existsSync(aggPath)) {
      try {
        aggregate = JSON.parse(fs.readFileSync(aggPath, 'utf8'));
      } catch {}
    }
    const head = renderCrossingHead(c, slug, aggregate, 'en', { fetchedAt: doc.fetched_at, pages });
    const html = injectSnapshot(rewriteIndex(originalIndex, head), snapshotHtml([c], portToSlug, doc.fetched_at, true, { history: bestTimeTableHtml(c, aggregate), links: crossingLinks(c, slug, 'en') }));
    const outDir = path.resolve(distDir, 'crossing', slug);
    fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(path.resolve(outDir, 'index.html'), html);
    crossingCount++;

    const esCrossingHead = renderCrossingHead(c, slug, aggregate, 'es', { fetchedAt: doc.fetched_at, pages });
    const esCrossingHtml = injectSnapshot(
      rewriteIndex(originalIndex, esCrossingHead),
      snapshotHtml([c], portToSlug, doc.fetched_at, true, { lang: 'es', history: bestTimeTableHtml(c, aggregate, { lang: 'es', name: crossingSearchName(c, 'es') }), links: crossingLinks(c, slug, 'es') }),
      { lang: 'es' },
    );
    const esOutDir = path.resolve(distDir, 'cruce', slug);
    fs.mkdirSync(esOutDir, { recursive: true });
    fs.writeFileSync(path.resolve(esOutDir, 'index.html'), esCrossingHtml);
    spanishCrossingCount++;
  }

  // Static hosts redirect legacy regional bookmarks into the shared map too.
  // Preserve query/lane context with URLSearchParams, not query concatenation.
  {
    const html = `<!doctype html><html lang="en"><head>
      <meta charset="UTF-8" /><meta name="viewport" content="width=device-width, initial-scale=1.0" />
      <meta name="robots" content="noindex, follow" />
      <meta http-equiv="refresh" content="0; url=/?area=san-diego-tijuana&amp;display=map" />
      <link rel="canonical" href="${BASE}/" /><title>Redirecting | BorderPulse</title>
      <script>const next=new URL('/',location.origin);next.search=location.search;next.searchParams.set('area','san-diego-tijuana');next.searchParams.set('display','map');next.hash=location.hash;location.replace(next.pathname+next.search+next.hash);</script>
      </head><body><p><a href="/?area=san-diego-tijuana&amp;display=map">Open San Diego–Tijuana in the border map</a></p></body></html>`;
    const outDir = path.resolve(distDir, `.${CONSOLE_PATH}`);
    fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(path.resolve(outDir, 'index.html'), html);
  }

  let blogPageCount = 0;
  let aliasPageCount = 0;
  if (posts.length > 0) {
    const indexHead = renderBlogIndexHead(posts);
    const blogListItems = posts
      .map((p) => `<li><a href="/blog/${esc(p.slug)}/" lang="${esc(p.lang || 'en')}">${esc(p.title)}</a>: ${esc(p.description || '')}</li>`)
      .join('\n      ');
    const blogIndexBody = `<main style="max-width:860px;margin:0 auto;padding:24px;font-family:system-ui,sans-serif;color:#0f172a">
    <h1>BorderPulse Blog</h1>
    <p>${esc(indexHead.desc)}</p>
    <ul>
      ${blogListItems}
    </ul>
  </main>`;
    const indexHtml = injectSnapshot(rewriteIndex(originalIndex, indexHead), blogIndexBody);
    const blogIndexDir = path.resolve(distDir, 'blog');
    fs.mkdirSync(blogIndexDir, { recursive: true });
    fs.writeFileSync(path.resolve(blogIndexDir, 'index.html'), indexHtml);
    blogPageCount++;

    for (const p of posts) {
      const author = authors[p.author];
      const head = renderBlogPostHead(p, author, posts);
      const headHtml = rewriteIndex(originalIndex, head);
      const articleHtml = renderBlogPostBody(p, author, posts);
      let html = injectBlogBody(headHtml, articleHtml);
      if (clinicPages.has(p.slug)) {
        // A separate document with only first-party scripts. Keep inline
        // structured data. No tracking script, ad frames or outbound referrer.
        html = html.replace(/<script\b[^>]*src="https:\/\/cloud\.umami\.is\/script\.js"[^>]*><\/script>/g, '')
          .replace('<head>', `<head>
    <meta name="clinic-page" content="1">
    <meta name="referrer" content="no-referrer">
    <meta http-equiv="Content-Security-Policy" content="script-src 'self'; connect-src 'self'; img-src 'self' data:; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'">`);
        if (!html.includes('name="clinic-page"') || html.includes('cloud.umami.is')) throw new Error(`Clinic isolation failed for ${p.slug}`);
      }
      const outDir = path.resolve(distDir, 'blog', p.slug);
      fs.mkdirSync(outDir, { recursive: true });
      fs.writeFileSync(path.resolve(outDir, 'index.html'), html);
      blogPageCount++;
    }
  }

  // All 42 report slugs have had a walk-or-drive page in production.
  // Resolve both the current slug and its aliases from this build's reports.
  // Only real comparisons are listed in the sitemap; don't chain redirects.
  const walkDestinations = new Map();
  for (const c of crossings) {
    const slug = portToSlug[c.port_number];
    if (!slug) continue;
    const available = hasPedestrianLane(c);
    walkDestinations.set(slug, {
      available,
      url: `${BASE}/${available ? 'walk-or-drive' : 'crossing'}/${slug}/`,
      // The original Eagle Pass II redirect used the URL itself as its
      // link text. Preserve that anchor during the search measurement.
      reportLabel: available || slug === 'eagle-pass-bridge-ii' ? null : `${c.name} report`,
    });
  }

  for (const [alias, portNumber] of Object.entries(slugs.SLUG_ALIASES || {})) {
    const canonicalSlug = portToSlug[portNumber];
    if (!canonicalSlug || canonicalSlug === alias) continue;
    const walk = walkDestinations.get(canonicalSlug);
    // /cruce/ gets the same aliases as /crossing/. Spanish guides linked
    // /cruce/el-paso-ysleta/, which was a hard 404.
    const aliasRoutes = [
      ['crossing', `${BASE}/crossing/${canonicalSlug}/`],
      ['cruce', `${BASE}/cruce/${canonicalSlug}/`],
      ['best-time', `${BASE}/best-time/${canonicalSlug}/`],
      ['walk-or-drive', walk.url, walk.reportLabel],
    ];
    for (const [route, target, reportLabel] of aliasRoutes) {
      const outDir = path.resolve(distDir, route, alias);
      fs.mkdirSync(outDir, { recursive: true });
      fs.writeFileSync(path.resolve(outDir, 'index.html'), renderRedirectPage(target, reportLabel));
      aliasPageCount++;
    }
  }

  // High-confidence legacy URLs seen in Search Console. Preserve link equity
  // without turning unrelated or spam-shaped 404s into valid pages.
  const legacyRedirects = [
    ['home', `${BASE}/`],
    ['Dashboard', `${BASE}/`],
    ['compare/el-paso-paso-del-norte-pdn-vs-el-paso-ysleta', `${BASE}/compare/el-paso-paso-del-norte-pdn-vs-ysleta/`],
  ];
  for (const [legacyPath, target] of legacyRedirects) {
    const outDir = path.resolve(distDir, ...legacyPath.split('/'));
    fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(path.resolve(outDir, 'index.html'), renderRedirectPage(target));
    aliasPageCount++;
  }

  // Legacy API docs URL. The visible page was removed; keep a noindex redirect
  // so old inbound links flow to methodology instead of a hard 404.
  {
    const apiDir = path.resolve(distDir, 'api');
    fs.mkdirSync(apiDir, { recursive: true });
    fs.writeFileSync(path.resolve(apiDir, 'index.html'), renderRedirectPage(`${BASE}/methodology/`));
  }

  let embedPageCount = 0;
  for (const c of crossings) {
    const slug = portToSlug[c.port_number];
    if (!slug) continue;
    const head = renderEmbedHead(c, slug);
    const html = applyNoindex(rewriteIndex(originalIndex, head));
    const outDir = path.resolve(distDir, 'embed', slug);
    fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(path.resolve(outDir, 'index.html'), html);
    embedPageCount++;
  }

  // /embed/city/:id — city widget, noindex like every embed. Canonical and
  // alternates point at the city page it credits.
  {
    const { CITIES } = await import(path.resolve(root, 'src/lib/sponsors.js'));
    for (const city of CITIES) {
      const canonical = `${BASE}/city/${city.id}/`;
      const head = {
        title: `${city.name} border wait times | BorderPulse`,
        desc: `Reported wait times at the crossings into ${city.name}, refreshed regularly.`,
        canonical,
        ogImage: `${BASE}/og-card.png`,
        jsonLd: [],
        hreflangs: [
          { lang: 'en', href: canonical },
          { lang: 'es', href: `${BASE}/ciudad/${city.id}/` },
          { lang: 'x-default', href: canonical },
        ],
      };
      const html = applyNoindex(rewriteIndex(originalIndex, head));
      const outDir = path.resolve(distDir, 'embed', 'city', city.id);
      fs.mkdirSync(outDir, { recursive: true });
      fs.writeFileSync(path.resolve(outDir, 'index.html'), html);
      embedPageCount++;
    }
  }

  // /methodology + /metodologia — twin bilingual routes, hreflang-paired.
  {
    const enCanonical = `${BASE}/methodology/`;
    const esCanonical = `${BASE}/metodologia/`;
    const hreflangs = [
      { lang: 'en', href: enCanonical },
      { lang: 'es', href: esCanonical },
      { lang: 'x-default', href: enCanonical },
    ];
    const breadcrumbFor = (canonical, label) => ({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'BorderPulse', item: BASE + '/' },
        { '@type': 'ListItem', position: 2, name: label, item: canonical },
      ],
    });
    const enHead = {
      lang: 'en',
      title: 'Methodology | BorderPulse',
      desc: 'CBP sources, report and retrieval clocks, medians, historical coverage and BorderPulse limits.',
      canonical: enCanonical,
      ogImage: `${BASE}/og-card.png`,
      jsonLd: [breadcrumbFor(enCanonical, 'Methodology')],
      hreflangs,
    };
    const esHead = {
      lang: 'es',
      title: 'Metodología | BorderPulse',
      desc: 'Fuentes de CBP, horas de reporte y consulta, medianas, cobertura histórica y límites de BorderPulse.',
      canonical: esCanonical,
      ogImage: `${BASE}/og-card.png`,
      jsonLd: [breadcrumbFor(esCanonical, 'Metodología')],
      hreflangs,
    };
    const enBody = `<main style="max-width:900px;margin:0 auto;padding:24px;font-family:system-ui,sans-serif;color:#0f172a"><p><a href="/">All crossings</a> · <a href="/metodologia/">Español</a></p><h1>Methodology</h1><p>${esc(enHead.desc)}</p><p>Northbound waits come from U.S. Customs and Border Protection (CBP). Historical summaries use 30-day medians by local weekday and hour.</p></main>`;
    const esBody = `<main lang="es" style="max-width:900px;margin:0 auto;padding:24px;font-family:system-ui,sans-serif;color:#0f172a"><p><a href="/es/">Todos los cruces</a> · <a href="/methodology/">English</a></p><h1>Metodología</h1><p>${esc(esHead.desc)}</p><p>Las esperas hacia EE.UU. provienen de Aduanas y Protección Fronteriza (CBP). Los resúmenes históricos usan medianas de 30 días por día y hora local.</p></main>`;
    const enHtml = injectSnapshot(rewriteIndex(originalIndex, enHead), enBody);
    const esHtml = injectSnapshot(rewriteIndex(originalIndex, esHead), esBody);
    const enDir = path.resolve(distDir, 'methodology');
    const esDir = path.resolve(distDir, 'metodologia');
    fs.mkdirSync(enDir, { recursive: true });
    fs.mkdirSync(esDir, { recursive: true });
    fs.writeFileSync(path.resolve(enDir, 'index.html'), enHtml);
    fs.writeFileSync(path.resolve(esDir, 'index.html'), esHtml);
  }

  // /feature-your-business + /anunciate — self-serve sponsor page, hreflang-paired.
  {
    const enCanonical = `${BASE}/feature-your-business/`;
    const esCanonical = `${BASE}/anunciate/`;
    const hreflangs = [
      { lang: 'en', href: enCanonical },
      { lang: 'es', href: esCanonical },
      { lang: 'x-default', href: enCanonical },
    ];
    const heads = [
      ['feature-your-business', {
        lang: 'en',
        title: 'Feature your business | BorderPulse',
        desc: 'A labeled spot on BorderPulse crossing pages for one business per category in each border city. $99 a month.',
        canonical: enCanonical, ogImage: `${BASE}/og-card.png`, jsonLd: [], hreflangs,
      }, `<main style="max-width:900px;margin:0 auto;padding:24px;font-family:system-ui,sans-serif;color:#0f172a"><p><a href="/">All crossings</a> · <a href="/anunciate/">Español</a></p><h1>Put your business in front of people crossing the border</h1><p>A labeled spot on BorderPulse crossing pages for one business per category in each border city. $99 a month.</p></main>`],
      ['anunciate', {
        lang: 'es',
        title: 'Anuncia tu negocio | BorderPulse',
        desc: 'Un espacio patrocinado en las páginas de cruces de BorderPulse para un negocio por categoría en cada ciudad fronteriza. $99 dólares al mes.',
        canonical: esCanonical, ogImage: `${BASE}/og-card.png`, jsonLd: [], hreflangs,
      }, `<main lang="es" style="max-width:900px;margin:0 auto;padding:24px;font-family:system-ui,sans-serif;color:#0f172a"><p><a href="/es/">Todos los cruces</a> · <a href="/feature-your-business/">English</a></p><h1>Pon tu negocio frente a quienes cruzan la frontera</h1><p>Un espacio patrocinado en las páginas de cruces de BorderPulse para un negocio por categoría en cada ciudad fronteriza. $99 dólares al mes.</p></main>`],
    ];
    for (const [route, head, body] of heads) {
      const outDir = path.resolve(distDir, route);
      fs.mkdirSync(outDir, { recursive: true });
      fs.writeFileSync(path.resolve(outDir, 'index.html'), injectSnapshot(rewriteIndex(originalIndex, head), body));
    }
  }

  // /media-kit + /kit-de-medios: one-page media kit for sponsors. Static, no app
  // script, noindex, hreflang-paired. Kept out of the sitemap; asserted in
  // check-sponsor-example.mjs instead.
  {
    const { mediaKitHtml } = await import('./lib/media-kit-html.mjs');
    for (const [route, lang] of [['media-kit', 'en'], ['kit-de-medios', 'es']]) {
      const outDir = path.resolve(distDir, route);
      fs.mkdirSync(outDir, { recursive: true });
      fs.writeFileSync(path.resolve(outDir, 'index.html'), mediaKitHtml(lang));
    }
  }

  // /city/:id + /ciudad/:id — one live wait report per border city (sponsor
  // cities also list businesses), hreflang-paired, with a visible snapshot.
  {
    const { cityReportHtml } = await import('./lib/city-report-html.mjs');
    const readAggregate = (slug) => {
      try { return JSON.parse(fs.readFileSync(path.resolve(root, 'public/data/aggregates', `${slug}.json`), 'utf8')); } catch { return null; }
    };
    for (const city of REPORT_CITIES) {
      const cityAggregates = Object.fromEntries(city.crossings.map(([slug]) => [slug, readAggregate(slug)]));
      const enCanonical = `${BASE}/city/${city.id}/`;
      const esCanonical = `${BASE}/ciudad/${city.id}/`;
      const hreflangs = [
        { lang: 'en', href: enCanonical },
        { lang: 'es', href: esCanonical },
        { lang: 'x-default', href: enCanonical },
      ];
      for (const [parts, lang, canonical] of [[['city', city.id], 'en', enCanonical], [['ciudad', city.id], 'es', esCanonical]]) {
        const { title, desc } = cityReportMeta(city, lang);
        const head = { lang, title, desc, canonical, ogImage: `${BASE}/og-card.png`, jsonLd: [], hreflangs };
        const outDir = path.resolve(distDir, ...parts);
        fs.mkdirSync(outDir, { recursive: true });
        fs.writeFileSync(
          path.resolve(outDir, 'index.html'),
          injectSnapshot(rewriteIndex(originalIndex, head), cityReportHtml(city, crossings, doc.fetched_at, lang, cityAggregates)),
        );
      }
    }
  }

  // /cities + /ciudades — every city with a report, hreflang-paired.
  {
    const hreflangs = [
      { lang: 'en', href: `${BASE}${CITIES_PATHS.en}` },
      { lang: 'es', href: `${BASE}${CITIES_PATHS.es}` },
      { lang: 'x-default', href: `${BASE}${CITIES_PATHS.en}` },
    ];
    for (const lang of ['en', 'es']) {
      const meta = CITIES_META[lang];
      const es = lang === 'es';
      const canonical = `${BASE}${CITIES_PATHS[lang]}`;
      const head = {
        lang, title: meta.title, desc: meta.desc, canonical, ogImage: `${BASE}/og-card.png`, hreflangs,
        jsonLd: [{
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'BorderPulse', item: `${BASE}${es ? '/es/' : '/'}` },
            { '@type': 'ListItem', position: 2, name: meta.h1, item: canonical },
          ],
        }],
      };
      const items = citiesIndexRows([], lang)
        .map(city => `<li><a href="${esc(city.href)}">${esc(city.name)}</a>: ${esc(city.crossings.map(row => row.label).join(', '))}</li>`).join('');
      const body = `<main style="max-width:1100px;margin:0 auto;padding:24px;font-family:system-ui,sans-serif;color:#0f172a"><h1>${esc(meta.h1)}</h1><p>${esc(meta.intro)}</p><ul>${items}</ul><p><a href="${es ? '/es/' : '/'}">${es ? 'Todos los cruces' : 'All crossings'}</a></p></main>`;
      const outDir = path.resolve(distDir, CITIES_PATHS[lang].replaceAll('/', ''));
      fs.mkdirSync(outDir, { recursive: true });
      fs.writeFileSync(path.resolve(outDir, 'index.html'), injectSnapshot(rewriteIndex(originalIndex, head), body));
    }
  }

  // /atlas + /es/atlas — interactive Crossing Atlas, hreflang-paired.
  {
    const enCanonical = `${BASE}/atlas/`;
    const esCanonical = `${BASE}/es/atlas/`;
    const hreflangs = [
      { lang: 'en', href: enCanonical },
      { lang: 'es', href: esCanonical },
      { lang: 'x-default', href: enCanonical },
    ];
    const atlasPages = [
      [['atlas'], {
        lang: 'en',
        title: ATLAS_META.en.title,
        desc: ATLAS_META.en.description,
        canonical: enCanonical,
        ogImage: `${BASE}/og/atlas.png`,
        jsonLd: [{
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'BorderPulse', item: `${BASE}/` },
            { '@type': 'ListItem', position: 2, name: 'Crossing Atlas', item: enCanonical },
          ],
        }],
        hreflangs,
      }, `<main style="max-width:1100px;margin:0 auto;padding:24px;font-family:system-ui,sans-serif;color:#0f172a"><h1>Crossing Atlas</h1><p>Explore US-Mexico live waits across 42 ports and the Washington-BC Canada pilot.</p><p><a href="/">All crossings</a> · <a href="/cities/">City directories</a></p></main>`],
      [['es', 'atlas'], {
        lang: 'es',
        title: ATLAS_META.es.title,
        desc: ATLAS_META.es.description,
        canonical: esCanonical,
        ogImage: `${BASE}/og/es-atlas.png`,
        jsonLd: [{
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'BorderPulse', item: `${BASE}/es/` },
            { '@type': 'ListItem', position: 2, name: 'Atlas de cruces', item: esCanonical },
          ],
        }],
        hreflangs,
      }, `<main style="max-width:1100px;margin:0 auto;padding:24px;font-family:system-ui,sans-serif;color:#0f172a"><h1>Atlas de cruces</h1><p>Explora las esperas en vivo entre EE.UU. y México (42 garitas) y el piloto Canadá-EE.UU.</p><p><a href="/es/">Todos los cruces</a> · <a href="/ciudades/">Directorios por ciudad</a></p></main>`],
    ];
    for (const [parts, head, body] of atlasPages) {
      const html = injectSnapshot(rewriteIndex(originalIndex, head), body);
      const outDir = path.resolve(distDir, ...parts);
      fs.mkdirSync(outDir, { recursive: true });
      fs.writeFileSync(path.resolve(outDir, 'index.html'), html);
    }
  }

  // /widget + /es/widget — how to embed the free wait-time widget, hreflang-paired.
  {
    const { WIDGET_META } = await import(path.resolve(root, 'src/lib/embedWidget.js'));
    const enCanonical = `${BASE}/widget/`;
    const esCanonical = `${BASE}/es/widget/`;
    const hreflangs = [
      { lang: 'en', href: enCanonical },
      { lang: 'es', href: esCanonical },
      { lang: 'x-default', href: enCanonical },
    ];
    const breadcrumb = (home, label, canonical) => ({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'BorderPulse', item: home },
        { '@type': 'ListItem', position: 2, name: label, item: canonical },
      ],
    });
    const body = (m, home) => `<main style="max-width:900px;margin:0 auto;padding:24px;font-family:system-ui,sans-serif;color:#0f172a"><h1>${esc(m.h1)}</h1><p>${esc(m.desc)}</p><p><a href="${home}">${home === '/' ? 'All crossings' : 'Todos los cruces'}</a></p></main>`;
    const widgetPages = [
      [['widget'], { lang: 'en', title: WIDGET_META.en.title, desc: WIDGET_META.en.desc, canonical: enCanonical, ogImage: `${BASE}/og-card.png`, jsonLd: [breadcrumb(`${BASE}/`, 'Free widget', enCanonical)], hreflangs }, body(WIDGET_META.en, '/')],
      [['es', 'widget'], { lang: 'es', title: WIDGET_META.es.title, desc: WIDGET_META.es.desc, canonical: esCanonical, ogImage: `${BASE}/og-card.png`, jsonLd: [breadcrumb(`${BASE}/es/`, 'Widget gratis', esCanonical)], hreflangs }, body(WIDGET_META.es, '/es/')],
    ];
    for (const [parts, head, pageBody] of widgetPages) {
      const html = injectSnapshot(rewriteIndex(originalIndex, head), pageBody);
      const outDir = path.resolve(distDir, ...parts);
      fs.mkdirSync(outDir, { recursive: true });
      fs.writeFileSync(path.resolve(outDir, 'index.html'), html);
    }
  }

  // /about — trust signal page with methodology + public stats + privacy
  {
    const aboutHead = {
      title: ABOUT_META.en.title,
      desc: ABOUT_META.en.description,
      canonical: `${BASE}/about/`,
      ogImage: `${BASE}/og-card.png`,
      jsonLd: [],
    };
    const about = aboutContent('en');
    const aboutSections = about.sections.map((s) => `<section id="${esc(s.id)}"><h2>${esc(s.heading)}</h2>${s.paragraphs.map((p) => `<p>${esc(p)}</p>`).join('')}</section>`).join('');
    const aboutLinks = about.links.map((l) => `<a href="${esc(l.href)}">${esc(l.label)}</a>`).join(' · ');
    const aboutBody = `<main style="max-width:900px;margin:0 auto;padding:24px;font-family:system-ui,sans-serif;color:#0f172a"><p><a href="/">All crossings</a></p><h1>${esc(about.h1)}</h1><p>${esc(about.intro)}</p>${aboutSections}<p>${aboutLinks}</p></main>`;
    const aboutHtml = injectSnapshot(rewriteIndex(originalIndex, aboutHead), aboutBody);
    const outDir = path.resolve(distDir, 'about');
    fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(path.resolve(outDir, 'index.html'), aboutHtml);
  }

  // Privacy notices are bilingual, crawlable, and linked from the ad unit.
  {
    const enCanonical = `${BASE}/privacy/`;
    const esCanonical = `${BASE}/privacidad/`;
    const hreflangs = [
      { lang: 'en', href: enCanonical },
      { lang: 'es', href: esCanonical },
      { lang: 'x-default', href: enCanonical },
    ];
    const enHead = {
      lang: 'en',
      title: 'Privacy and advertising | BorderPulse',
      desc: 'How BorderPulse uses browser preferences, analytics, and sponsored listings.',
      canonical: enCanonical,
      ogImage: `${BASE}/og-card.png`,
      jsonLd: [],
      hreflangs,
    };
    const esHead = {
      ...enHead,
      lang: 'es',
      title: 'Privacidad y publicidad | BorderPulse',
      desc: 'Cómo BorderPulse usa preferencias del navegador, analítica y anuncios patrocinados.',
      canonical: esCanonical,
    };
    for (const [route, head] of [['privacy', enHead], ['privacidad', esHead]]) {
      const outDir = path.resolve(distDir, route);
      fs.mkdirSync(outDir, { recursive: true });
      const es = head.lang === 'es';
      const notice = privacyParagraphs(head.lang);
      const google = googlePrivacyNotice(head.lang);
      const section = (id, title, paragraphs, links = []) => `<section id="${esc(id)}" class="my-6"><h2 class="text-xl font-semibold">${esc(title)}</h2>${paragraphs.map(text => `<p class="my-3">${esc(text)}</p>`).join('')}${links.map(link => `<p><a class="underline" href="${esc(link.href)}"${/^https?:/.test(link.href) ? ' target="_blank" rel="noopener noreferrer"' : ''}>${esc(link.label)}</a></p>`).join('')}</section>`;
      const body = `<main class="mx-auto max-w-[900px] p-4 sm:p-6">
        <a href="/">${es ? 'Todos los cruces' : 'All crossings'}</a>
        <h1 class="text-2xl font-bold">${es ? 'Privacidad y datos' : 'Privacy and data'}</h1>
        ${section('cameras', es ? 'Cámaras públicas' : 'Public cameras', [notice.cameras], [{ href: 'https://policies.google.com/privacy', label: es ? 'Aviso de privacidad de Google' : 'Google Privacy Policy' }])}
        ${section('public-site', es ? 'El sitio público' : 'The public site', [notice.publicSite, notice.analytics])}
        ${section('clinic-requests', es ? 'Solicitudes a clínicas' : 'Clinic requests', [notice.clinicRequests])}
        ${section('wait-alerts', es ? 'Alertas de espera' : 'Wait alerts', [notice.waitAlerts])}
        ${section('advertising', es ? 'Anuncios patrocinados' : 'Sponsored listings', [notice.sponsorships])}
        ${section('google-advertising', google.title, google.paragraphs, google.links)}
        ${privacyRightsSections(head.lang).map(s => section(s.id, s.heading, s.paragraphs, s.links)).join('\n        ')}
        <p>${PRIVACY_UPDATED[es ? 'es' : 'en']}</p>
      </main>`;
      const html = injectSnapshot(rewriteIndex(originalIndex, head), body);
      fs.writeFileSync(path.resolve(outDir, 'index.html'), html);
    }
  }

  // Terms, disclosures and accessibility: bilingual twins written from the
  // same module the React pages render (src/lib/legalPages.js).
  for (const route of LEGAL_ROUTES) {
    const page = legalPage(route.key, route.lang);
    const enPath = page.paths.en;
    const esPath = page.paths.es;
    const head = {
      lang: page.lang,
      title: page.title,
      desc: page.description,
      canonical: `${BASE}${page.path}`,
      ogImage: `${BASE}/og-card.png`,
      jsonLd: [],
      hreflangs: [
        { lang: 'en', href: `${BASE}${enPath}` },
        { lang: 'es', href: `${BASE}${esPath}` },
        { lang: 'x-default', href: `${BASE}${enPath}` },
      ],
    };
    const es = page.lang === 'es';
    const sections = page.sections.map((s) => `<section id="${esc(s.id)}" class="my-6"><h2 class="text-xl font-semibold">${esc(s.heading)}</h2>${s.paragraphs.map((text) => `<p class="my-3">${esc(text)}</p>`).join('')}${(s.links || []).map((link) => `<p><a class="underline" href="${esc(link.href)}" target="_blank" rel="noopener noreferrer">${esc(link.label)}</a></p>`).join('')}</section>`).join('\n        ');
    const body = `<main class="mx-auto max-w-[900px] p-4 sm:p-6">
        <a href="${es ? '/es/' : '/'}">${es ? 'Todos los cruces' : 'All crossings'}</a>
        <h1 class="text-2xl font-bold">${esc(page.h1)}</h1>
        <p>${esc(page.intro)}</p>
        ${sections}
        <p>${esc(page.updated)}</p>
      </main>`;
    const html = injectSnapshot(rewriteIndex(originalIndex, head), body);
    const outDir = path.resolve(distDir, page.path.replace(/^\/|\/$/g, ''));
    fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(path.resolve(outDir, 'index.html'), html);
  }

  const fmtHour = (h) => (Number.isInteger(h) ? `${h % 12 || 12} ${h >= 12 ? 'PM' : 'AM'}` : null);
  const readAgg = (slug) => {
    const aggPath = path.resolve(aggregatesDir, `${slug}.json`);
    if (!fs.existsSync(aggPath)) return null;
    try { return JSON.parse(fs.readFileSync(aggPath, 'utf8')); } catch { return null; }
  };

  // /best-time index hub — links to every generated best-time page.
  {
    const canonical = `${BASE}/best-time/`;
    const breadcrumb = {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'BorderPulse', item: `${BASE}/` },
        { '@type': 'ListItem', position: 2, name: 'Best time to cross', item: canonical },
      ],
    };
    const itemList = {
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: 'Best times to cross U.S.-Mexico border crossings',
      numberOfItems: crossings.length,
      itemListElement: crossings.map((crossing, index) => {
        const slug = portToSlug[crossing.port_number];
        return {
          '@type': 'ListItem',
          position: index + 1,
          name: crossing.name,
          url: `${BASE}/best-time/${slug}/`,
        };
      }),
    };
    const bestTimeIndex = bestTimeIndexMeta('en', crossings.length);
    const indexHead = {
      title: bestTimeIndex.title,
      desc: bestTimeIndex.description,
      canonical,
      ogImage: `${BASE}/og-card.png`,
      jsonLd: [breadcrumb, itemList],
    };
    const bestRows = crossings.map((crossing) => {
      const slug = portToSlug[crossing.port_number];
      if (!slug) return '';
      const agg = readAgg(slug);
      const h = fmtHour(agg?.overall_best_hour);
      const detail = h && agg?.overall_best_median != null ? `Lightest around ${h} (median ${agg.overall_best_median} min)` : '30-day pattern';
      return `<li><a href="/best-time/${esc(slug)}/">${esc(crossing.name)}</a>: ${esc(detail)}</li>`;
    }).filter(Boolean).join('\n      ');
    const bestIndexBody = `<main style="max-width:1100px;margin:0 auto;padding:24px;font-family:system-ui,sans-serif;color:#0f172a">
    <p><a href="/">All crossings</a></p>
    <h1>Best time to cross: historical patterns by crossing</h1>
    <p>${esc(bestTimeIndex.description)}</p>
    <ul>
      ${bestRows}
    </ul>
  </main>`;
    const indexHtml = injectSnapshot(rewriteIndex(originalIndex, indexHead), bestIndexBody);
    const outDir = path.resolve(distDir, 'best-time');
    fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(path.resolve(outDir, 'index.html'), indexHtml);
  }

  const slugToCrossing = {};
  for (const c of crossings) {
    const s = portToSlug[c.port_number];
    if (s) slugToCrossing[s] = c;
  }
  let bestTimePageCount = 0;
  for (const c of crossings) {
    const slug = portToSlug[c.port_number];
    if (!slug) continue;
    const aggregate = readAgg(slug);
    const head = renderBestTimeHead(c, slug, aggregate);
    const links = planningLinks(c, slug, slugToCrossing)
      .map(({ path, label }) => `<li><a href="${esc(path)}">${esc(label)}</a></li>`).join('');
    const body = `<main style="max-width:1100px;margin:0 auto;padding:24px;font-family:system-ui,sans-serif;color:#0f172a">
    <p><a href="/">All crossings</a> · <a href="/best-time/">Best time index</a> · <a href="/crossing/${esc(slug)}/">Current ${esc(c.name)} wait</a></p>
    <h1>Best time to cross ${esc(c.name)}</h1>
    <p>${esc(head.desc)}</p>
    ${bestTimeTableHtml(c, aggregate)}
    ${links ? `<nav aria-label="Crossing options"><h2>Crossing options</h2><ul>${links}</ul></nav>` : ''}
  </main>`;
    const html = injectSnapshot(rewriteIndex(originalIndex, head), body);
    const outDir = path.resolve(distDir, 'best-time', slug);
    fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(path.resolve(outDir, 'index.html'), html);
    bestTimePageCount++;
  }

  // /compare/<slugA>-vs-<slugB> — programmatic SEO seed pairs.
  // Hand-picked high-traffic same-region pairs the user actually searches
  // for ("X vs Y which is faster"). Add more pairs here as the
  // routing patterns change.
  let comparePageCount = 0;
  for (const [aSlug, bSlug] of COMPARE_PAIRS) {
    const cA = slugToCrossing[aSlug];
    const cB = slugToCrossing[bSlug];
    if (!cA || !cB) continue;
    const pair = `${aSlug}-vs-${bSlug}`;
    const title = compareTitle(cA.name, cB.name);
    const desc = compareDescription(cA.name, cB.name);
    const canonical = `${BASE}/compare/${pair}/`;
    const ogImage = `${BASE}/og-card.png`;
    const breadcrumb = {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'BorderPulse', item: BASE + '/' },
        { '@type': 'ListItem', position: 2, name: cA.name, item: `${BASE}/crossing/${aSlug}/` },
        { '@type': 'ListItem', position: 3, name: `vs ${cB.name}`, item: canonical },
      ],
    };
    const head = { title, desc, canonical, ogImage, jsonLd: [breadcrumb] };
    const waitA = availableLaneWait(cA, 'passenger_standard');
    const waitB = availableLaneWait(cB, 'passenger_standard');
    const aggA = readAgg(aSlug);
    const aggB = readAgg(bSlug);
    const compareBody = `<main style="max-width:1100px;margin:0 auto;padding:24px;font-family:system-ui,sans-serif;color:#0f172a">
    <p><a href="/">All crossings</a> · <a href="/crossing/${esc(aSlug)}/">${esc(cA.name)}</a> · <a href="/crossing/${esc(bSlug)}/">${esc(cB.name)}</a></p>
    <h1>${esc(cA.name)} vs ${esc(cB.name)}</h1>
    <p>${esc(desc)} These figures do not include total trip time.</p>
    ${waitSnapshotNote(doc.fetched_at, cA)}
    <ul>
      <li><strong>${esc(cA.name)}</strong>: ${waitA != null ? `${waitA} min reported` : 'no report'}${aggA?.overall_median != null ? ` · 30-day median ${aggA.overall_median} min` : ''} · <a href="/best-time/${esc(aSlug)}/">Best time to cross ${esc(cA.name)}</a></li>
      <li><strong>${esc(cB.name)}</strong>: ${waitB != null ? `${waitB} min reported` : 'no report'}${aggB?.overall_median != null ? ` · 30-day median ${aggB.overall_median} min` : ''} · <a href="/best-time/${esc(bSlug)}/">Best time to cross ${esc(cB.name)}</a></li>
    </ul>
  </main>`;
    const html = injectSnapshot(rewriteIndex(originalIndex, head), compareBody);
    const outDir = path.resolve(distDir, 'compare', pair);
    fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(path.resolve(outDir, 'index.html'), html);
    comparePageCount++;
  }

  // Preserve the old URL while a comparison is unavailable. A later build
  // with an eligible lane replaces the fallback at exactly the same path.
  let walkOrDriveCount = 0;
  for (const c of crossings) {
    const slug = portToSlug[c.port_number];
    if (!slug) continue;
    const walk = walkDestinations.get(slug);
    const outDir = path.resolve(distDir, 'walk-or-drive', slug);
    fs.mkdirSync(outDir, { recursive: true });
    if (!walk.available) {
      fs.writeFileSync(path.resolve(outDir, 'index.html'), renderRedirectPage(walk.url, walk.reportLabel));
      aliasPageCount++;
      continue;
    }
    const title = walkOrDriveTitle(c.name);
    const desc = walkOrDriveDescription(c.name);
    const canonical = walk.url;
    const ogImage = `${BASE}/og/${slug}.png`;
    const breadcrumb = {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'BorderPulse', item: BASE + '/' },
        { '@type': 'ListItem', position: 2, name: c.name, item: `${BASE}/crossing/${slug}/` },
        { '@type': 'ListItem', position: 3, name: 'Walk or drive', item: canonical },
      ],
    };
    const head = { title, desc, canonical, ogImage, jsonLd: [breadcrumb] };
    const veh = availableLaneWait(c, 'passenger_standard');
    const ped = availableLaneWait(c, 'pedestrian_standard');
    const walkBody = `<main style="max-width:1100px;margin:0 auto;padding:24px;font-family:system-ui,sans-serif;color:#0f172a">
    <p><a href="/">All crossings</a> · <a href="/crossing/${esc(slug)}/">${esc(c.name)} report</a></p>
    <h1>${slug === 'san-ysidro' ? 'San Ysidro pedestrian wait time vs. driving' : `Walk or drive across ${esc(c.name)}?`}</h1>
    <p>${esc(desc)}</p>
    ${waitSnapshotNote(doc.fetched_at, c)}
    <ul>
      <li>Standard vehicle lane: ${veh != null ? `${veh} min` : 'no report'}</li>
      <li>Standard pedestrian lane: ${ped != null ? `${ped} min` : 'no report'}</li>
    </ul>
    ${slug === 'san-ysidro' ? '<p>Northbound from Tijuana. CBP reports a single pedestrian wait per lane type here. This feed does not separate PedEast and PedWest. <a href="/blog/san-ysidro-weekend-walk-or-drive/">See 18 weekend comparisons at San Ysidro</a></p>' : ''}
    <p><a href="/best-time/${esc(slug)}/">Best time to cross ${esc(c.name)}</a></p>
  </main>`;
    const html = injectSnapshot(rewriteIndex(originalIndex, head), walkBody);
    fs.writeFileSync(path.resolve(outDir, 'index.html'), html);
    walkOrDriveCount++;
  }

  let laneFlipCount = 0;
  {
    const laneFlipFile = path.resolve(root, 'public/data/lane-flips.json');
    const artifact = fs.existsSync(laneFlipFile)
      ? JSON.parse(fs.readFileSync(laneFlipFile, 'utf8'))
      : { crossings: [] };
    const entries = laneFlipEntries(artifact);
    const summary = (entry) => {
      const items = Object.entries(entry?.lanes || {}).map(([key, stats]) =>
        `<li>${esc(laneLabel(key, 'en'))}: reported slower in ${Number(stats?.slower) || 0} of ${Number(stats?.paired) || 0} fetches with both lane values in the retained archive.</li>`,
      ).join('');
      const title = entry ? `Lane Flip Watch at ${entry.name}` : 'Lane Flip Watch';
      return `<main style="max-width:1100px;margin:0 auto;padding:24px;font-family:system-ui,sans-serif;color:#0f172a">
        <p><a href="/">${esc('All crossings')}</a>${entry ? ` · <a href="/lane-flip/">Lane Flip Watch</a>` : ''}</p>
        <h1>${esc(title)}</h1>
        <p>${esc(checkNote('en'))} <a href="https://bwt.cbp.gov/">CBP border wait times</a>.</p>
        <p>Ready Lane and SENTRI are compared with reported general passenger waits. Ready pedestrian is compared with reported general pedestrian waits. Hours use the crossing local time of each stored fetch. Missing reports are not counted as zero.</p>
        <p>${esc(historyNotice(artifact, Date.now(), 'en'))}</p>
        <p>${esc(archiveCaveat('en'))}</p>
        <p>${esc(eligibilityNote('en'))}</p>
        ${items ? `<ul>${items}</ul>` : '<p>Archive counts appear when both lane values were retained.</p>'}
      </main>`;
    };
    const indexCanonical = `${BASE}/lane-flip/`;
    const indexHead = {
      title: indexTitle('en'),
      desc: indexDescription('en'),
      canonical: indexCanonical,
      ogImage: `${BASE}/og-card.png`,
      jsonLd: [{
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'BorderPulse', item: `${BASE}/` },
          { '@type': 'ListItem', position: 2, name: 'Lane Flip Watch', item: indexCanonical },
        ],
      }, {
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: 'Lane Flip Watch crossings',
        numberOfItems: entries.length,
        itemListElement: entries.map((entry, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          name: entry.name,
          url: `${BASE}/lane-flip/${entry.slug}/`,
        })),
      }],
    };
    const indexList = entries.map(entry => `    <li><a href="/lane-flip/${esc(entry.slug)}/">${esc(entry.name)}</a></li>`).join('\n');
    const indexHtml = injectSnapshot(
      rewriteIndex(originalIndex, indexHead),
      `${summary(null)}<ul>\n${indexList}\n</ul>`,
    );
    fs.mkdirSync(path.resolve(distDir, 'lane-flip'), { recursive: true });
    fs.writeFileSync(path.resolve(distDir, 'lane-flip/index.html'), indexHtml);
    for (const entry of entries) {
      const canonical = `${BASE}/lane-flip/${entry.slug}/`;
      const head = {
        title: detailTitle(entry.name, 'en'),
        desc: detailDescription(entry.name, 'en'),
        canonical,
        ogImage: `${BASE}/og-card.png`,
        jsonLd: [{
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'BorderPulse', item: `${BASE}/` },
            { '@type': 'ListItem', position: 2, name: 'Lane Flip Watch', item: indexCanonical },
            { '@type': 'ListItem', position: 3, name: entry.name, item: canonical },
          ],
        }],
      };
      const html = injectSnapshot(rewriteIndex(originalIndex, head), summary(entry));
      const outDir = path.resolve(distDir, 'lane-flip', entry.slug);
      fs.mkdirSync(outDir, { recursive: true });
      fs.writeFileSync(path.resolve(outDir, 'index.html'), html);
      laneFlipCount += 1;
    }
  }

  // Last: every page above is on disk, so each can preload its route chunk.
  const preloaded = addRoutePreloads(distDir);
  console.log(`[prerender] added route chunk preloads to ${preloaded} pages`);

  console.log(
    `[prerender] wrote ${crossingCount} crossing pages + ${spanishCrossingCount} spanish crossing pages + ${blogPageCount} blog pages + ${aliasPageCount} alias pages + ${embedPageCount} embed pages + ${bestTimePageCount} best-time pages + ${comparePageCount} compare pages + ${walkOrDriveCount} walk-or-drive pages + ${laneFlipCount} lane-flip pages + crawlable nav on homepage`,
  );
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
