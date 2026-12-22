// Dated road and travel notices ("2026-11-04-sr75-...") go stale within weeks.
// They stay live and linked from the blog, but out of the sitemap, so search
// engines spend their visits on pages that keep their value.
export const isDatedNotice = (slug) => /^\d{4}-\d{2}-\d{2}-/.test(String(slug || ''));
