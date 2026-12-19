import { describe, expect, it } from "vitest";
import { neededGrade } from "@/lib/domain/grades";

describe("calculadora de nota necesaria", () => {
  it("nota necesaria en el final", () => {
    const r = neededGrade(
      [
        { weight: 20, grade: 6 },
        { weight: 20, grade: 8 },
        { weight: 60, grade: null, isFinal: true },
      ],
      7,
    );
    // asegurado: 1.2 + 1.6 = 2.8 → faltan 4.2 sobre 6 puntos → 7
    expect(r).toMatchObject({ status: "needed", needed: 7, current: 2.8, warnings: [] });
  });
  it("objetivo ya conseguido", () => {
    const r = neededGrade([{ weight: 70, grade: 10 }, { weight: 30, grade: null, isFinal: true }], 5);
    expect(r.status).toBe("achieved");
  });
  it("objetivo imposible", () => {
    const r = neededGrade([{ weight: 80, grade: 2 }, { weight: 20, grade: null, isFinal: true }], 7);
    expect(r).toMatchObject({ status: "impossible" });
    if (r.status === "impossible") expect(r.needed).toBeGreaterThan(10);
  });
  it("avisa si los pesos no suman 100 y normaliza", () => {
    const r = neededGrade([{ weight: 30, grade: 5 }, { weight: 30, grade: null, isFinal: true }], 5);
    expect(r.warnings).toContain("weightsNot100");
    expect(r).toMatchObject({ status: "needed", needed: 5 });
  });
  it("avisa si falta el examen final", () => {
    expect(neededGrade([{ weight: 100, grade: null }], 5).warnings).toContain("noFinal");
  });
  it("todo calificado: devuelve la nota final", () => {
    expect(neededGrade([{ weight: 50, grade: 6 }, { weight: 50, grade: 8, isFinal: true }], 5)).toMatchObject({
      status: "complete",
      finalGrade: 7,
    });
  });
});
