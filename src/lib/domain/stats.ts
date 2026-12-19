import { addDays, weekStart, weekdayIndex } from "./dates";

const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
export const round1 = (n: number | null) => (n == null ? null : Math.round(n * 10) / 10);

/** Suma valores por semana (lunes) para las últimas `weeks` semanas, de la más antigua a la actual. */
export function weeklySums(items: { date: string; value: number }[], today: string, weeks = 4) {
  const current = weekStart(today);
  const starts = Array.from({ length: weeks }, (_, i) => addDays(current, (i - weeks + 1) * 7));
  return starts.map((ws) => ({
    weekStart: ws,
    value: items.filter((it) => it.date >= ws && it.date < addDays(ws, 7)).reduce((s, it) => s + it.value, 0),
  }));
}

/**
 * Ánimo medio según si la noche anterior se durmió al menos `threshold` horas.
 * El sueño registrado el día D corresponde a la noche previa al día D.
 */
export function moodBySleep(
  checkins: { date: string; mood: number | null }[],
  sleep: { date: string; sleep_hours: number | null }[],
  threshold = 7,
) {
  const s = new Map(sleep.filter((x) => x.sleep_hours != null).map((x) => [x.date, x.sleep_hours as number]));
  const enough: number[] = [], little: number[] = [];
  for (const c of checkins) {
    if (c.mood == null || !s.has(c.date)) continue;
    (s.get(c.date)! >= threshold ? enough : little).push(c.mood);
  }
  return { enough: round1(avg(enough)), little: round1(avg(little)), samples: enough.length + little.length };
}

/** Día de la semana (0 = lunes) con más minutos de estudio de media; null sin datos. */
export function bestStudyWeekday(sessions: { date: string; minutes: number }[]) {
  if (!sessions.length) return null;
  const totals = Array(7).fill(0) as number[];
  for (const s of sessions) totals[weekdayIndex(s.date)] += s.minutes;
  const max = Math.max(...totals);
  return max > 0 ? totals.indexOf(max) : null;
}

export const average = (xs: (number | null | undefined)[]) => round1(avg(xs.filter((x): x is number => x != null)));
