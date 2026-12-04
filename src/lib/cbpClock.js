// CBP writes each lane's report clock in English ("At 5:00 pm PST", "At Noon
// CST"). Spanish pages show the same clock in Spanish ("5:00 p. m. PST"): the
// hour, minutes and time zone stay exactly as CBP sent them, only the words
// change. Anything that does not read as a plain clock is returned unchanged.
// Kept small: the city page bundle is close to its budget.
const CLOCK = /^(?:at\s+)?(?:(noon)|(midnight)|(\d{1,2}):(\d{2})\s*([ap])\.?\s?m\.?)(?:\s+([PMCE][SD]T))?$/i;

export function cbpClock(updateTime, language) {
  const m = language === 'es' && typeof updateTime === 'string' && updateTime.trim().match(CLOCK);
  if (!m) return updateTime;
  const time = m[1] ? '12:00 p. m.' : m[2] ? '12:00 a. m.' : `${+m[3]}:${m[4]} ${/p/i.test(m[5]) ? 'p' : 'a'}. m.`;
  return m[6] ? `${time} ${m[6].toUpperCase()}` : time;
}
