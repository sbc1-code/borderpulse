// Lengths Google shows whole in a search result, and the helpers that keep
// generated titles and descriptions inside them. Titles are measured with the
// brand suffix; the suffix is the first thing dropped, the meaning the last.
export const TITLE_MAX = 60;
export const DESCRIPTION_MAX = 160;
export const BRAND_SUFFIX = ' | BorderPulse';

const len = text => [...text].length;

// Candidates are ordered by meaning, best first. The first one that fits wins,
// with the brand suffix if there is room and without it if not; when none
// fits, the last one stands bare.
export function fitTitle(candidates, { suffix = BRAND_SUFFIX, max = TITLE_MAX } = {}) {
  const list = candidates.filter(Boolean);
  for (const c of list) {
    if (len(c) + len(suffix) <= max) return `${c}${suffix}`;
    if (len(c) <= max) return c;
  }
  return list[list.length - 1];
}

// First candidate that fits; the last one always stands.
export function fitDescription(candidates, { max = DESCRIPTION_MAX } = {}) {
  const list = candidates.filter(Boolean);
  return list.find(c => len(c) <= max) || list[list.length - 1];
}

// Blog and guide titles: the post's own title, with the brand suffix when it fits.
export const blogPostTitle = (title) => fitTitle([title]);
