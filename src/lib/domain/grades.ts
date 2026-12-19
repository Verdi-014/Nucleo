export type GradeItem = { weight: number; grade: number | null; isFinal?: boolean };

export type NeededResult =
  | { status: "achieved"; current: number; pendingWeight: number; warnings: Warning[] }
  | { status: "impossible"; needed: number; current: number; pendingWeight: number; warnings: Warning[] }
  | { status: "needed"; needed: number; current: number; pendingWeight: number; warnings: Warning[] }
  | { status: "complete"; finalGrade: number; warnings: Warning[] };

export type Warning = "weightsNot100" | "noFinal";

const r2 = (n: number) => Math.round(n * 100) / 100;

/**
 * Nota media necesaria (0-10) en lo que queda pendiente para alcanzar `target`.
 * Si solo queda el examen final, es la "nota necesaria en el final".
 * `current` es la nota acumulada (puntos ya asegurados sobre 10).
 */
export function neededGrade(items: GradeItem[], target: number): NeededResult {
  const warnings: Warning[] = [];
  const totalWeight = items.reduce((s, i) => s + i.weight, 0);
  if (Math.abs(totalWeight - 100) > 0.01) warnings.push("weightsNot100");
  if (!items.some((i) => i.isFinal)) warnings.push("noFinal");

  const scale = totalWeight > 0 ? 100 / totalWeight : 1; // normaliza si no suman 100
  const earned = items.filter((i) => i.grade != null).reduce((s, i) => s + (i.weight * scale * (i.grade as number)) / 100, 0);
  const pendingWeight = items.filter((i) => i.grade == null).reduce((s, i) => s + i.weight * scale, 0);
  const current = r2(earned);

  if (pendingWeight <= 0) return { status: "complete", finalGrade: current, warnings };
  if (earned >= target) return { status: "achieved", current, pendingWeight: r2(pendingWeight), warnings };

  const needed = r2(((target - earned) * 100) / pendingWeight);
  if (needed > 10) return { status: "impossible", needed, current, pendingWeight: r2(pendingWeight), warnings };
  return { status: "needed", needed, current, pendingWeight: r2(pendingWeight), warnings };
}
