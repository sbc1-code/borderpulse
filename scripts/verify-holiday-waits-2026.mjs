// Recomputes every figure in the "Holiday border waits 2026" posts
// (holiday-border-waits-2026.mdx, tiempos-de-espera-fiestas-2026.mdx) from
// data/archive and fails loudly when one does not match.
// Run with: node scripts/verify-holiday-waits-2026.mjs
//
// Method, fixed window (not rolling):
// - CBP-reported northbound waits from data/archive (rows only on change).
// - One value per port, lane and UTC hour: the last report in that hour,
//   carried forward at most 3 empty hours.
// - Hours and dates in the port's local time. "Daytime" is 7 AM to 9 PM.
import fs from 'node:fs';
import path from 'node:path';

const ROOT = new URL('../data/archive/2026', import.meta.url).pathname;
const PORTS = {
  '250401': ['San Ysidro', 'America/Los_Angeles'],
  '250601': ['Otay Mesa', 'America/Los_Angeles'],
  '250302': ['Calexico West', 'America/Los_Angeles'],
  '250501': ['Tecate', 'America/Los_Angeles'],
  '250201': ['Andrade', 'America/Los_Angeles'],
  '240201': ['Bridge of the Americas', 'America/Denver'],
  '240202': ['Paso del Norte', 'America/Denver'],
  '535501': ['Brownsville B&M', 'America/Chicago'],
};
const LANES = new Set(['passenger_standard', 'passenger_sentri', 'pedestrian_standard']);
const HOUR = 3600e3;

// series[port][lane] = Map(hourStartMs -> minutes)
const series = {};
for (const month of fs.readdirSync(ROOT).sort()) {
  for (const file of fs.readdirSync(path.join(ROOT, month)).sort()) {
    const lines = fs.readFileSync(path.join(ROOT, month, file), 'utf8').trim().split('\n');
    const head = lines.shift().split(',');
    const ix = Object.fromEntries(head.map((h, i) => [h, i]));
    for (const line of lines) {
      const c = line.split(',');
      const port = c[ix.canonical_port];
      const lane = c[ix.lane];
      if (!PORTS[port] || !LANES.has(lane) || c[ix.delay_minutes] === '') continue;
      const t = Date.parse(c[ix.fetched_at]);
      const h = Math.floor(t / HOUR) * HOUR;
      ((series[port] ??= {})[lane] ??= new Map()).set(h, { t, m: Number(c[ix.delay_minutes]) });
    }
  }
}

const fmt = {};
const local = (ms, tz) => {
  fmt[tz] ??= new Intl.DateTimeFormat('en-US', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23', weekday: 'short' });
  const p = Object.fromEntries(fmt[tz].formatToParts(new Date(ms)).map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, hour: Number(p.hour), dow: p.weekday };
};

// hourly[port][lane] = [{ms, m, date, hour, dow}]
const hourly = {};
for (const [port, lanes] of Object.entries(series)) {
  for (const [lane, map] of Object.entries(lanes)) {
    const keys = [...map.keys()].sort((a, b) => a - b);
    const out = [];
    let last = null; let gap = 0;
    for (let h = keys[0]; h <= keys.at(-1); h += HOUR) {
      if (map.has(h)) { last = map.get(h).m; gap = 0; } else { gap += 1; if (gap > 3) last = null; }
      if (last !== null) out.push({ ms: h, m: last, ...local(h, PORTS[port][1]) });
    }
    (hourly[port] ??= {})[lane] = out;
  }
}

const mean = (a) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : NaN);
const day = (x) => x.hour >= 7 && x.hour <= 21;
const inRange = (x, a, b) => x.date >= a && x.date <= b;
const std = (port) => hourly[port].passenger_standard;

let pass = 0; const fails = [];
const check = (label, actual, expected) => {
  if (Math.round(actual) === expected) pass += 1;
  else fails.push(`${label}: post says ${expected}, data says ${Math.round(actual)}`);
};

// Daytime average and highest report, Oct 15 to Dec 14
const AVG = { '250401': [104, 240], '250601': [91, 280], '250302': [80, 240], '250501': [67, 300], '240201': [66, 120], '240202': [62, 100], '535501': [61, 240], '250201': [42, 210] };
for (const [port, [avg, max]] of Object.entries(AVG)) {
  const rows = std(port).filter((x) => day(x) && inRange(x, '2026-10-15', '2026-12-14'));
  check(`${PORTS[port][0]} daytime avg`, mean(rows.map((x) => x.m)), avg);
  check(`${PORTS[port][0]} highest`, Math.max(...rows.map((x) => x.m)), max);
}

// Thanksgiving Wed Nov 25 to Sun Nov 29 vs the same weekdays Oct 28 to Nov 22
const WTS = new Set(['Wed', 'Thu', 'Fri', 'Sat', 'Sun']);
const TG = { '250201': [38, 61], '250501': [59, 89], '250302': [71, 94], '250401': [102, 122], '535501': [57, 64], '240201': [63, 68], '240202': [62, 66], '250601': [92, 97] };
const posts = ['holiday-border-waits-2026', 'tiempos-de-espera-fiestas-2026'].map(slug =>
  fs.readFileSync(new URL(`../src/content/blog/${slug}.mdx`, import.meta.url), 'utf8'));
const spanishNames = { '250302': 'Calexico Oeste', '240201': 'Puente de las Américas' };
for (const [port, [base, tg]] of Object.entries(TG)) {
  const d = std(port).filter(day);
  const normal = mean(d.filter((x) => inRange(x, '2026-10-28', '2026-11-22') && WTS.has(x.dow)).map((x) => x.m));
  const holiday = mean(d.filter((x) => inRange(x, '2026-11-25', '2026-11-29')).map((x) => x.m));
  const name = PORTS[port][0];
  check(`${name} normal`, normal, base);
  check(`${name} thanksgiving`, holiday, tg);
  // Compute changes from unrounded means, then check the actual copy in both languages.
  const pct = Math.round(100 * (holiday / normal - 1));
  for (const [i, post] of posts.entries()) {
    const label = i === 1 ? spanishNames[port] ?? name : name;
    const row = `| ${label} | ${base} min | ${tg} min | +${pct}% |`;
    if (!post.includes(row)) fails.push(`${i ? 'ES' : 'EN'} missing ${row}`);
    if (port === '250201' && !post.includes(`**${pct}%**`)) fails.push(`Andrade summary should say ${pct}%`);
  }
}

// Thanksgiving weekend peaks (Nov 25 to Nov 30), with local day and hour
const PEAK = { '250501': [300, '2026-11-29', 20], '250302': [240, '2026-11-29', 16], '250401': [220, '2026-11-29', 13], '250201': [210, '2026-11-26', 21], '250601': [190, '2026-11-29', 17], '535501': [180, '2026-11-28', 18] };
for (const [port, [m, date, hour]] of Object.entries(PEAK)) {
  const rows = std(port).filter((x) => inRange(x, '2026-11-25', '2026-11-30'));
  const top = Math.max(...rows.map((x) => x.m));
  check(`${PORTS[port][0]} peak`, top, m);
  const first = rows.find((x) => x.m === top);
  check(`${PORTS[port][0]} peak at ${date} ${hour}h`, first && first.date === date && first.hour === hour ? 1 : 0, 1);
}

// Weekend daytime averages: Thanksgiving weekend (Nov 28-29) and Dec 12-13
const WE = { '250401': [161, 154], '250302': [133, 113], '250501': [125, 117], '240201': [72, 78] };
for (const [port, [tg, last]] of Object.entries(WE)) {
  const d = std(port).filter(day);
  check(`${PORTS[port][0]} Thanksgiving weekend`, mean(d.filter((x) => inRange(x, '2026-11-28', '2026-11-29')).map((x) => x.m)), tg);
  check(`${PORTS[port][0]} Dec 12-13`, mean(d.filter((x) => inRange(x, '2026-12-12', '2026-12-13')).map((x) => x.m)), last);
}

// Best and worst hours, Oct 15 to Dec 14, 5 AM to 10 PM
const byHour = (rows) => {
  const g = {};
  for (const x of rows) (g[x.hour] ??= []).push(x.m);
  return Object.entries(g).map(([h, a]) => [Number(h), mean(a)]);
};
const WEEKEND = new Set(['Sat', 'Sun']);
const HOURS = {
  // port: [weekend best hour, its avg, weekend worst hour, its avg, weekday best hour, its avg]
  '250401': [5, 61, 16, 173, 22, 51],
  '250601': [5, 57, 19, 148, 22, 43],
  '250302': [5, 21, 19, 128, 22, 53],
  '240201': [5, 22, 17, 84, 22, 44],
  '240202': [5, 21, 15, 79, 22, 35],
};
for (const [port, [wb, wbm, ww, wwm, db, dbm]] of Object.entries(HOURS)) {
  const rows = std(port).filter((x) => x.hour >= 5 && x.hour <= 22 && inRange(x, '2026-10-15', '2026-12-14'));
  const we = byHour(rows.filter((x) => WEEKEND.has(x.dow)));
  const wd = byHour(rows.filter((x) => !WEEKEND.has(x.dow)));
  const lo = (a) => a.reduce((p, q) => (q[1] < p[1] ? q : p));
  const hi = (a) => a.reduce((p, q) => (q[1] > p[1] ? q : p));
  const n = PORTS[port][0];
  check(`${n} weekend best hour`, lo(we)[0], wb); check(`${n} weekend best avg`, lo(we)[1], wbm);
  check(`${n} weekend worst hour`, hi(we)[0], ww); check(`${n} weekend worst avg`, hi(we)[1], wwm);
  check(`${n} weekday best hour`, lo(wd)[0], db); check(`${n} weekday best avg`, lo(wd)[1], dbm);
}

// SENTRI saving (standard minus SENTRI, same hour), and walking vs driving
const SENTRI = { '250401': 84, '250601': 71, '250302': 68, '240202': 59 };
for (const [port, saved] of Object.entries(SENTRI)) {
  const s = new Map(hourly[port].passenger_sentri.map((x) => [x.ms, x.m]));
  const diffs = std(port).filter((x) => day(x) && inRange(x, '2026-10-15', '2026-12-14') && s.has(x.ms)).map((x) => x.m - s.get(x.ms));
  check(`${PORTS[port][0]} SENTRI saving`, mean(diffs), saved);
}
const WALK = { '250401': 33, '240201': 6 };
for (const [port, walk] of Object.entries(WALK)) {
  check(`${PORTS[port][0]} pedestrian avg`, mean(hourly[port].pedestrian_standard.filter((x) => day(x) && inRange(x, '2026-10-15', '2026-12-14')).map((x) => x.m)), walk);
}

// Christmas week (Dec 24, Dec 25, Dec 26-27) against earlier December weekends (Dec 5-20, Sat/Sun)
const XMAS = {
  // port: [Dec 24, Dec 25 or null, Dec 26-27, earlier weekends]
  '250401': [11, null, 79, 157], '250601': [12, 23, 68, 117], '250302': [46, 23, 95, 116], '250501': [38, 53, 134, 134],
  '240201': [26, 42, 74, 76], '240202': [27, 38, 67, 71], '535501': [28, 38, 93, 58], '250201': [17, 26, 72, 86],
};
for (const [port, [eve, xmas, wkend, base]] of Object.entries(XMAS)) {
  const d = std(port).filter(day);
  const n = PORTS[port][0];
  check(`${n} Dec 24`, mean(d.filter((x) => x.date === '2026-12-24').map((x) => x.m)), eve);
  const x25 = d.filter((x) => x.date === '2026-12-25');
  if (xmas === null) check(`${n} Dec 25 too few reports`, x25.length < 12 ? 1 : 0, 1);
  else check(`${n} Dec 25`, mean(x25.map((x) => x.m)), xmas);
  check(`${n} Dec 26-27`, mean(d.filter((x) => inRange(x, '2026-12-26', '2026-12-27')).map((x) => x.m)), wkend);
  check(`${n} earlier Dec weekends`, mean(d.filter((x) => inRange(x, '2026-12-05', '2026-12-20') && WEEKEND.has(x.dow)).map((x) => x.m)), base);
}
// Tecate peak on Sunday Dec 27 at noon
{
  const t = std('250501').filter((x) => x.date === '2026-12-27');
  const top = Math.max(...t.map((x) => x.m));
  check('Tecate Dec 27 peak', top, 210);
  check('Tecate Dec 27 peak at noon', t.find((x) => x.m === top).hour === 12 ? 1 : 0, 1);
}

if (fails.length) {
  console.error(`verify-holiday-waits-2026: ${fails.length} mismatch(es), ${pass} ok`);
  for (const f of fails) console.error(`  - ${f}`);
  process.exit(1);
}
console.log(`verify-holiday-waits-2026: ${pass} archive checks passed, including review of both Thanksgiving tables and Andrade summaries`);
