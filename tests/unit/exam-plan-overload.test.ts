import { describe, expect, it } from "vitest";
import { planExamReview } from "@/lib/domain/exam-plan";
import { weekLoad } from "@/lib/domain/overload";

describe("plan de examen", () => {
  it("reparte con peso creciente y víspera ligera", () => {
    const p = planExamReview({ today: "2026-12-14", examDate: "2026-12-19", totalMinutes: 300, capacity: () => 120 });
    const total = p.blocks.reduce((s, b) => s + b.minutes, 0);
    expect(total).toBe(300);
    expect(p.shortfall).toBe(0);
    expect(p.blocks.at(-1)?.date).toBe("2026-12-18");
    expect(p.blocks.at(-1)!.minutes).toBeLessThanOrEqual(45);
    expect(p.blocks[0].minutes).toBeLessThan(p.blocks[3].minutes);
    expect(p.blocks.every((b) => b.minutes % 5 === 0 && b.minutes <= 120)).toBe(true);
  });
  it("respeta la capacidad e informa de lo que no cabe", () => {
    const p = planExamReview({ today: "2026-12-14", examDate: "2026-12-16", totalMinutes: 300, capacity: () => 60 });
    expect(p.blocks.reduce((s, b) => s + b.minutes, 0)).toBe(105); // 60 + víspera 45
    expect(p.shortfall).toBe(195);
  });
  it("salta días sin capacidad", () => {
    const p = planExamReview({ today: "2026-12-14", examDate: "2026-12-18", totalMinutes: 120, capacity: (d) => (d === "2026-12-15" ? 0 : 90) });
    expect(p.blocks.find((b) => b.date === "2026-12-15")).toBeUndefined();
    expect(p.blocks.reduce((s, b) => s + b.minutes, 0)).toBe(120);
  });
  it("examen hoy o pasado: sin plan", () => {
    expect(planExamReview({ today: "2026-12-14", examDate: "2026-12-14", totalMinutes: 60, capacity: () => 60 }).blocks).toEqual([]);
  });
});

describe("sobrecarga semanal", () => {
  it("detecta cuando las horas estimadas superan las libres", () => {
    const free = [60, 60, 60, 60, 60, 0, 0]; // 300
    const ok = weekLoad("2026-12-16", [{ date: "2026-12-15", minutes: 120 }], free);
    expect(ok).toMatchObject({ plannedMin: 120, freeMin: 300, overloaded: false });
    const bad = weekLoad("2026-12-16", [
      { date: "2026-12-14", minutes: 200 },
      { date: "2026-12-18", minutes: 150 },
      { date: "2026-12-25", minutes: 999 }, // otra semana: no cuenta
    ], free);
    expect(bad).toMatchObject({ plannedMin: 350, overloaded: true });
    expect(bad.days[0]).toEqual({ date: "2026-12-14", planned: 200, free: 60 });
  });
});
