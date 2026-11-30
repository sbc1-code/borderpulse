// Destination guides list their places as TouristAttraction items with
// the official site (and coordinates when an official page gives them), so search engines can tie the guide to
// each place. Only places named in frontmatter are emitted.
export function placesJsonLd(post, canonical) {
  if (!post.places || !post.places.length) return null;
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: post.title,
    url: canonical,
    itemListElement: post.places.map((p, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      item: {
        '@type': 'TouristAttraction',
        name: p.name,
        url: p.url,
        ...(p.lat != null && p.lng != null
          ? { geo: { '@type': 'GeoCoordinates', latitude: p.lat, longitude: p.lng } }
          : {}),
        address: { '@type': 'PostalAddress', addressRegion: p.region, addressCountry: p.country },
      },
    })),
  };
}

// A guide with a place in Mexico must open with the State Department advisory:
// an <OfficialSource> pointing at travel.state.gov before the first section.
export function advisoryLeads(body) {
  const firstSection = body.search(/^## /m);
  const head = firstSection === -1 ? body : body.slice(0, firstSection);
  return /<OfficialSource\b[^>]*url="https:\/\/travel\.state\.gov\//.test(head);
}
