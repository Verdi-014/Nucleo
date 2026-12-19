import { addDays } from "./dates";

/**
 * Racha amable: un día suelto sin actividad NO rompe la racha (ni resta).
 * Solo dos días seguidos sin actividad la cortan. Hoy, si aún no hay actividad,
 * no cuenta como día perdido (el día no ha terminado).
 * Devuelve el número de días activos de la racha actual.
 */
export function computeStreak(activeDates: Iterable<string>, today: string, maxLookback = 400): number {
  const set = new Set(activeDates);
  let count = 0;
  let missedInARow = 0;
  for (let i = 0; i < maxLookback; i++) {
    const day = addDays(today, -i);
    if (set.has(day)) {
      count += 1;
      missedInARow = 0;
    } else if (i === 0) {
      continue; // hoy todavía está en curso
    } else {
      missedInARow += 1;
      if (missedInARow >= 2) break;
    }
  }
  return count;
}
