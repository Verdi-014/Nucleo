import { describe, expect, it } from "vitest";
import { reviewCard } from "@/lib/domain/sm2";

const fresh = { ease: 2.5, interval_days: 0, repetitions: 0 };
const today = "2026-12-19";

describe("SM-2", () => {
  it("primera y segunda respuesta correcta: 1 y 6 días", () => {
    const r1 = reviewCard(fresh, "good", today);
    expect(r1).toMatchObject({ repetitions: 1, interval_days: 1, due_on: "2026-12-20", ease: 2.5 });
    const r2 = reviewCard(r1, "good", today);
    expect(r2).toMatchObject({ repetitions: 2, interval_days: 6 });
  });
  it("después multiplica por la facilidad", () => {
    const r3 = reviewCard({ ease: 2.5, interval_days: 6, repetitions: 2 }, "good", today);
    expect(r3.interval_days).toBe(15);
  });
  it("'Otra vez' reinicia repeticiones y baja la facilidad", () => {
    const r = reviewCard({ ease: 2.5, interval_days: 15, repetitions: 3 }, "again", today);
    expect(r).toMatchObject({ repetitions: 0, interval_days: 1 });
    expect(r.ease).toBeCloseTo(1.96, 2);
  });
  it("'Difícil' baja la facilidad pero avanza", () => {
    const r = reviewCard({ ease: 2.5, interval_days: 6, repetitions: 2 }, "hard", today);
    expect(r.ease).toBeCloseTo(2.36, 2);
    expect(r.repetitions).toBe(3);
  });
  it("'Fácil' sube la facilidad", () => {
    expect(reviewCard(fresh, "easy", today).ease).toBeCloseTo(2.6, 2);
  });
  it("la facilidad nunca baja de 1.3", () => {
    let c = { ease: 1.35, interval_days: 1, repetitions: 0 };
    for (let i = 0; i < 5; i++) c = reviewCard(c, "again", today);
    expect(c.ease).toBe(1.3);
  });
});
