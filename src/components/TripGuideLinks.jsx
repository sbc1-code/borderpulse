import { Link } from 'react-router-dom';

// Links to a city's destination guides (places within about two hours of the
// crossing, one guide per side). Renders nothing for a city without guides.
const mxPlace = (city, lang) => (city.tripGuides.mx.place ? city.tripGuides.mx.place[lang] : city.name);

export function tripGuideLinks(city, lang) {
  if (!city || !city.tripGuides) return [];
  const es = lang === 'es';
  const out = [];
  if (city.tripGuides.us) {
    out.push({
      slug: city.tripGuides.us[es ? 'es' : 'en'],
      label: es ? `Paseos de un día desde ${city.from.es}` : `Day trips from ${city.from.en}`,
    });
  }
  if (city.tripGuides.mx) {
    out.push({
      slug: city.tripGuides.mx[es ? 'es' : 'en'],
      label: es ? `Paseos de un día desde ${mxPlace(city, 'es')}` : `Day trips from ${mxPlace(city, 'en')}`,
    });
  }
  return out;
}

export default function TripGuideLinks({ city, lang, className = '' }) {
  const links = tripGuideLinks(city, lang);
  if (!links.length) return null;
  return (
    <p className={`text-sm ${className}`}>
      {links.map((l, i) => (
        <span key={l.slug}>
          {i > 0 && <span aria-hidden="true" className="mx-2 text-slate-400">·</span>}
          <Link to={`/blog/${l.slug}/`} className="inline-flex min-h-11 items-center text-emerald-700 underline dark:text-emerald-400">
            {l.label}
          </Link>
        </span>
      ))}
    </p>
  );
}
