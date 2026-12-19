import { addDays, weekdayIndex } from "./dates";

export type Recurrence = { freq: "daily" } | { freq: "weekly"; weekdays: number[] } | { freq: "monthly" };

/** Siguiente fecha de una tarea repetitiva a partir de su fecha actual. */
export function nextOccurrence(from: string, r: Recurrence): string {
  if (r.freq === "daily") return addDays(from, 1);
  if (r.freq === "weekly") {
    const wd = r.weekdays?.length ? [...r.weekdays].sort() : [weekdayIndex(from)];
    for (let i = 1; i <= 7; i++) {
      const d = addDays(from, i);
      if (wd.includes(weekdayIndex(d))) return d;
    }
    return addDays(from, 7);
  }
  // mensual: mismo día del mes siguiente (o último día si no existe)
  const [y, m, d] = from.split("-").map(Number);
  const ny = m === 12 ? y + 1 : y;
  const nm = m === 12 ? 1 : m + 1;
  const last = new Date(Date.UTC(ny, nm, 0)).getUTCDate();
  return `${ny}-${String(nm).padStart(2, "0")}-${String(Math.min(d, last)).padStart(2, "0")}`;
}
