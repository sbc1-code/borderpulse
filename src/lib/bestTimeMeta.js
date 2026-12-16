import { fitDescription, fitTitle } from './searchSnippet.js';

// Shared with the prerenderer. Keep this route independent of the copy for
// the compare and walk-or-drive pages so it only downloads its own text.
const shortName = (name) => String(name).split(' - ').pop();

export function bestTimeTitle(name, language = 'en') {
  return language === 'es'
    ? fitTitle([
      `Mejor hora para cruzar ${name}: hora por hora`,
      `Mejor hora para cruzar ${name}`,
      `Mejor hora para cruzar ${shortName(name)}`,
    ])
    : fitTitle([
      `Best time to cross ${name}: hour by hour`,
      `Best time to cross ${name}`,
      `Best time to cross ${shortName(name)}`,
    ]);
}

// Keep the reported minimum in search previews when it is available. A
// midnight hour or a zero-minute median is a valid reading.
export function bestTimeDescription(name, aggregate, language = 'en') {
  const hour = aggregate?.overall_best_hour;
  const median = aggregate?.overall_best_median;
  const usable = Number.isInteger(hour) && hour >= 0 && hour < 24 && Number.isFinite(median) && median >= 0;
  const time = usable && `${hour % 12 || 12} ${hour < 12 ? 'AM' : 'PM'}`;
  return language === 'es'
    ? fitDescription([
      usable && `${name} registró menos espera a la${hour % 12 === 1 ? '' : 's'} ${time} (mediana de ${median} min). Historial de 30 días de CBP para autos en fila normal.`,
      `${name} por día y hora. Consulta 30 días de esperas históricas de CBP para autos en fila normal.`,
    ])
    : fitDescription([
      usable && `${name} had the shortest waits at ${time} (median ${median} min). See 30 days of CBP standard car lane data by weekday and hour.`,
      `Compare historical wait times at ${name} by weekday and hour using 30 days of CBP standard car lane data.`,
    ]);
}
