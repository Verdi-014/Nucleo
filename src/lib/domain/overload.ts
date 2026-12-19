import { weekDates } from "./dates";

export type LoadItem = { date: string | null; minutes: number };
export type WeekLoad = {
  days: { date: string; planned: number; free: number }[];
  plannedMin: number;
  freeMin: number;
  overloaded: boolean;
  ratio: number;
};

/** Carga de la semana (tareas estimadas + estudio planificado) frente al tiempo libre. */
export function weekLoad(anyDateInWeek: string, items: LoadItem[], freeMinutes: number[], threshold = 1): WeekLoad {
  const dates = weekDates(anyDateInWeek);
  const days = dates.map((date, i) => ({
    date,
    planned: items.filter((it) => it.date === date).reduce((s, it) => s + (it.minutes || 0), 0),
    free: freeMinutes[i] ?? 0,
  }));
  const plannedMin = days.reduce((s, d) => s + d.planned, 0);
  const freeMin = days.reduce((s, d) => s + d.free, 0);
  const ratio = freeMin > 0 ? plannedMin / freeMin : plannedMin > 0 ? Infinity : 0;
  return { days, plannedMin, freeMin, overloaded: ratio > threshold, ratio };
}
