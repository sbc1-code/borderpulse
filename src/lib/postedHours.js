// CBP posts each crossing's hours in English ("24 hrs/day", "6 am-10 pm",
// "6 am-Midnight"). Spanish pages say the same hours in Spanish ("24 horas al
// día", "6 a. m. a 10 p. m.", "6 a. m. a medianoche"). The times stay exactly
// as CBP sent them; only the words change. Anything that does not read as one
// of these plain forms is returned unchanged. English is always unchanged.
const ALWAYS = /^24\s*hrs?\s*\/\s*day$/i;
const POINT = /^(?:(noon)|(midnight)|(\d{1,2})(?::(\d{2}))?\s*([ap])\.?\s?m\.?)$/i;

function spanishPoint(text) {
  const m = text.trim().match(POINT);
  if (!m) return null;
  if (m[1]) return 'mediodía';
  if (m[2]) return 'medianoche';
  return `${+m[3]}${m[4] ? `:${m[4]}` : ''} ${/p/i.test(m[5]) ? 'p' : 'a'}. m.`;
}

export function postedHoursText(hours, language) {
  if (language !== 'es' || typeof hours !== 'string') return hours;
  const text = hours.trim();
  if (ALWAYS.test(text)) return '24 horas al día';
  const parts = text.split('-');
  if (parts.length !== 2) return hours;
  const [from, to] = parts.map(spanishPoint);
  return from && to ? `${from} a ${to}` : hours;
}

// The moment a published snapshot was fetched, in words a reader can use:
// "viernes, 4 de diciembre de 2026, 2:38 p.m. MST". The zone is always named,
// since one snapshot can cover crossings in several time zones.
export function snapshotStamp(fetchedAt, language, timeZone = 'America/Los_Angeles') {
  const time = Date.parse(fetchedAt);
  if (!Number.isFinite(time)) return null;
  const date = new Date(time);
  const stamp = new Intl.DateTimeFormat(language === 'es' ? 'es-MX' : 'en-US', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
    hour: 'numeric', minute: '2-digit', timeZone,
  }).format(date);
  // Spanish formatting names the zone "GMT-7"; use the same abbreviation CBP
  // uses in its report clock ("MST") in both languages.
  const zone = new Intl.DateTimeFormat('en-US', { timeZone, timeZoneName: 'short' })
    .formatToParts(date).find(part => part.type === 'timeZoneName')?.value;
  return zone ? `${stamp} ${zone}` : stamp;
}
