// One scale and one set of words for a wait, everywhere a number is shown:
// the crossing page, the home list, the hourly chart and the best-time bars.
// Thresholds are the existing ones from getStatusForWait (15 and 45 minutes);
// the hourly chart used to draw its own 30/60 scale, so the same 40 minutes
// was amber in one place and green in another.
import { getStatusForWait } from '../components/utils/crossingDirection.js';

export const WAIT_STATUS = {
  good: {
    en: 'Light', es: 'Corta', range: { en: 'under 15 min', es: 'menos de 15 min' },
    text: 'text-emerald-700 dark:text-emerald-400',
    chip: 'bg-emerald-100 text-emerald-900 dark:bg-emerald-900/60 dark:text-emerald-100',
    dot: 'bg-emerald-600 dark:bg-emerald-400',
    fill: 'rgb(16 185 129)',
  },
  moderate: {
    en: 'Moderate', es: 'Moderada', range: { en: '15 to 44 min', es: '15 a 44 min' },
    text: 'text-amber-700 dark:text-amber-400',
    chip: 'bg-amber-100 text-amber-900 dark:bg-amber-900/60 dark:text-amber-100',
    dot: 'bg-amber-500 dark:bg-amber-400',
    fill: 'rgb(245 158 11)',
  },
  heavy: {
    en: 'Heavy', es: 'Larga', range: { en: '45 min or more', es: '45 min o más' },
    text: 'text-rose-700 dark:text-rose-400',
    chip: 'bg-rose-100 text-rose-900 dark:bg-rose-900/60 dark:text-rose-100',
    dot: 'bg-rose-600 dark:bg-rose-400',
    fill: 'rgb(190 18 60)',
  },
  // CBP published nothing for this lane. Not the same as no line.
  unknown: {
    en: 'No report', es: 'Sin reporte',
    text: 'text-slate-700 dark:text-slate-300',
    chip: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200',
    dot: 'bg-slate-400',
    fill: 'rgb(226 232 240)',
  },
  // A number exists, but CBP's own clock shows it is hours old (reportAge.js).
  older: {
    en: 'Older report', es: 'Reporte anterior',
    text: 'text-slate-500 dark:text-slate-400',
    chip: 'bg-slate-200 text-slate-800 dark:bg-slate-700 dark:text-slate-100',
    dot: 'bg-slate-400',
    fill: 'rgb(148 163 184)',
  },
};

export function waitStatusKey(wait, { older = false } = {}) {
  if (wait == null) return 'unknown';
  if (older) return 'older';
  return getStatusForWait(wait);
}

export function waitStatus(wait, options) {
  return WAIT_STATUS[waitStatusKey(wait, options)];
}

export const statusLabel = (status, language = 'en') => (language === 'es' ? status.es : status.en);
