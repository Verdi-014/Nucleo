import { addDays, diffDays } from "./dates";

export type ExamPlanInput = {
  today: string;
  examDate: string;
  totalMinutes: number;
  /** Minutos disponibles para estudiar cada día (ya descontada otra carga) */
  capacity: (date: string) => number;
  /** Repaso de la víspera, ligero */
  eveMax?: number;
};
export type ExamPlan = { blocks: { date: string; minutes: number }[]; shortfall: number };

const round5 = (n: number) => Math.floor(n / 5) * 5;

/**
 * Reparte el repaso entre hoy y la víspera del examen con peso creciente
 * (más cerca del examen, más repaso; espaciado), respetando la capacidad diaria
 * y dejando la víspera como repaso ligero.
 */
export function planExamReview({ today, examDate, totalMinutes, capacity, eveMax = 45 }: ExamPlanInput): ExamPlan {
  const days = diffDays(today, examDate);
  if (days <= 0 || totalMinutes <= 0) return { blocks: [], shortfall: Math.max(0, totalMinutes) };

  const dates = Array.from({ length: days }, (_, i) => addDays(today, i));
  const caps = dates.map((d, i) => {
    const cap = Math.max(0, capacity(d));
    return i === days - 1 ? Math.min(cap, eveMax) : cap;
  });
  const weights = dates.map((_, i) => i + 1);
  const alloc = dates.map(() => 0);

  let remaining = round5(totalMinutes);
  // Asignación iterativa proporcional a los pesos, recortando por capacidad.
  for (let iter = 0; iter < 10 && remaining >= 5; iter++) {
    const open = dates.map((_, i) => i).filter((i) => caps[i] - alloc[i] >= 5);
    if (!open.length) break;
    const wSum = open.reduce((s, i) => s + weights[i], 0);
    let given = 0;
    for (const i of open) {
      const share = round5((remaining * weights[i]) / wSum);
      const add = Math.min(share, round5(caps[i] - alloc[i]));
      alloc[i] += add;
      given += add;
    }
    if (given === 0) {
      // Restos pequeños: de 5 en 5 empezando por los días más cercanos al examen.
      for (const i of [...open].reverse()) {
        if (remaining - given < 5) break;
        if (caps[i] - alloc[i] >= 5) {
          alloc[i] += 5;
          given += 5;
        }
      }
      if (given === 0) break;
    }
    remaining -= given;
  }

  return {
    blocks: dates.map((date, i) => ({ date, minutes: alloc[i] })).filter((b) => b.minutes > 0),
    shortfall: Math.max(0, remaining),
  };
}
