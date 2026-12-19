import { describe, expect, it } from "vitest";
import { isHighLoad, buildTodayPlan, type PlanTask, type TodayInput } from "@/lib/domain/today-rules";

const today = "2026-12-16"; // miércoles
const task = (id: string, o: Partial<PlanTask> = {}): PlanTask => ({
  id, title: id, priority: 2, due_on: null, estimated_min: 30, pinned_on: null, ...o,
});
const base: TodayInput = {
  today,
  freeMinutesToday: 200,
  recentStress: [2, 2, 2, 2],
  daysSinceActiveBreak: 0,
  tasks: [
    task("lejana", { due_on: "2026-12-30" }),
    task("mañana", { due_on: "2026-12-17" }),
    task("alta", { priority: 3 }),
    task("vencida", { due_on: "2026-12-14" }),
    task("fijada", { pinned_on: today }),
  ],
  exams: [],
};

describe("buildTodayPlan", () => {
  it("día normal: capacidad completa, 3 prioridades ordenadas", () => {
    const p = buildTodayPlan(base);
    expect(p.lowEnergy).toBe(false);
    expect(p.capacityMin).toBe(200);
    expect(p.priorities.map((t) => t.id)).toEqual(["fijada", "vencida", "mañana"]);
    expect(p.messages).toEqual([]);
    expect(p.suggestedStudyMin).toBe(30);
  });

  it("poco sueño reduce la carga y deja solo lo urgente", () => {
    const p = buildTodayPlan({ ...base, sleepHours: 5 });
    expect(p.lowEnergy).toBe(true);
    expect(p.capacityMin).toBe(120);
    expect(p.priorities.map((t) => t.id)).toEqual(["fijada", "vencida", "mañana"]);
    expect(p.priorities.every((t) => t.urgent || t.pinned_on === today)).toBe(true);
    expect(p.messages[0]).toEqual({ key: "lowEnergy", params: { percent: 60 } });
  });

  it("ánimo o energía bajos también activan la regla", () => {
    expect(buildTodayPlan({ ...base, mood: 2 }).lowEnergy).toBe(true);
    expect(buildTodayPlan({ ...base, energy: 1 }).lowEnergy).toBe(true);
    expect(buildTodayPlan({ ...base, mood: 3, energy: 3, sleepHours: 7 }).lowEnergy).toBe(false);
  });

  it("con energía baja, una tarea no urgente no entra", () => {
    const p = buildTodayPlan({ ...base, energy: 2, tasks: [task("lejana", { due_on: "2026-12-30" })] });
    expect(p.priorities).toEqual([]);
  });

  it("examen a menos de 7 días aumenta el estudio sugerido (con tope por capacidad)", () => {
    const exam = { id: "e", title: "Cálculo", subjectName: "Mates", due_on: "2026-12-18" }; // 2 días
    const p = buildTodayPlan({ ...base, exams: [exam] });
    expect(p.examSoon?.daysLeft).toBe(2);
    expect(p.suggestedStudyMin).toBe(105); // 30 + 5*15
    const tight = buildTodayPlan({ ...base, freeMinutesToday: 100, exams: [exam] });
    expect(tight.suggestedStudyMin).toBe(60); // 60 % de 100
    const far = buildTodayPlan({ ...base, exams: [{ ...exam, due_on: "2026-12-30" }] });
    expect(far.examSoon).toBeNull();
    expect(far.suggestedStudyMin).toBe(30);
  });

  it("estrés alto 3 de los últimos 4 días activa el modo carga alta", () => {
    const p = buildTodayPlan({ ...base, recentStress: [4, 5, null, 4] });
    expect(p.highLoad).toBe(true);
    expect(p.capacityMin).toBe(160);
    expect(p.priorities).toHaveLength(2);
    expect(p.messages.map((m) => m.key)).toContain("highLoad");
    expect(buildTodayPlan({ ...base, recentStress: [4, 2, 3, 4] }).highLoad).toBe(false);
  });

  it("3 o más días sin pausas activas: sugerencia amable", () => {
    expect(buildTodayPlan({ ...base, daysSinceActiveBreak: 3 }).messages.map((m) => m.key)).toContain("breaks");
    expect(buildTodayPlan({ ...base, daysSinceActiveBreak: null }).messages.map((m) => m.key)).toContain("breaks");
    expect(buildTodayPlan({ ...base, daysSinceActiveBreak: 2 }).messages.map((m) => m.key)).not.toContain("breaks");
  });

  it("el domingo propone la revisión semanal y avisa de sobrecarga", () => {
    expect(buildTodayPlan({ ...base, today: "2026-12-20" }).messages.map((m) => m.key)).toContain("sundayReview");
    expect(
      buildTodayPlan({ ...base, today: "2026-12-20", nextWeekOverloaded: true }).messages.map((m) => m.key),
    ).toContain("sundayOverload");
  });
});

describe("isHighLoad", () => {
  it("needs 3 of the last 4 days with stress >= 4", () => {
    expect(isHighLoad([4, 5, null, 4])).toBe(true);
    expect(isHighLoad([5, 5, 2, 3])).toBe(false);
    expect(isHighLoad([5, 5, 5, 1, 1])).toBe(false); // only the last 4 count
    expect(isHighLoad([])).toBe(false);
  });
});
