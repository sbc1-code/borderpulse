// Optional per-post FAQ: `faq` in frontmatter is a list of { q, a }. Each
// answer must also appear, word for word, in the post's visible text
// (faqAnswersMissing in blog-schema.js, checked by build-blog-index), so the
// FAQPage structured data never says something the page does not.

export function blogFaqJsonLd(post, canonical) {
  if (!post.faq || !post.faq.length) return null;
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    url: canonical,
    inLanguage: post.lang === 'es' ? 'es-MX' : 'en-US',
    mainEntity: post.faq.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  };
}
