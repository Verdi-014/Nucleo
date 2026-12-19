import { addDays } from "./dates";

export type Grade = "again" | "hard" | "good" | "easy";
export const GRADE_QUALITY: Record<Grade, number> = { again: 1, hard: 3, good: 4, easy: 5 };

export type CardState = { ease: number; interval_days: number; repetitions: number };
export type ReviewResult = CardState & { due_on: string; quality: number };

/** Algoritmo SM-2 (SuperMemo 2) con cuatro botones. */
export function reviewCard(card: CardState, grade: Grade, today: string): ReviewResult {
  const q = GRADE_QUALITY[grade];
  let { ease, interval_days: interval, repetitions } = card;

  if (q < 3) {
    repetitions = 0;
    interval = 1;
  } else {
    repetitions += 1;
    if (repetitions === 1) interval = 1;
    else if (repetitions === 2) interval = 6;
    else interval = Math.round(interval * ease);
    if (grade === "easy") interval = Math.max(interval, Math.round(interval * 1.3));
  }
  ease = Math.max(1.3, ease + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)));
  ease = Math.round(ease * 100) / 100;

  return { ease, interval_days: interval, repetitions, due_on: addDays(today, interval), quality: q };
}
