// Optional per-post FAQ: `faq` in frontmatter is a list of { q, a }. Each
// answer must also appear, word for word, in the post's visible text, so the
// FAQPage structured data never says something the page does not.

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
