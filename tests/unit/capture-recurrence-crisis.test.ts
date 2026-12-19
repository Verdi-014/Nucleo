import { describe, expect, it } from "vitest";
import { parseQuickCapture } from "@/lib/domain/quick-capture";
import { nextOccurrence } from "@/lib/domain/recurrence";
import { detectCrisis } from "@/lib/domain/crisis";

const today = "2026-12-16"; // miércoles

describe("captura rápida", () => {
  it("entiende hoy, mañana y pasado mañana", () => {
    expect(parseQuickCapture("Llamar a Marta hoy", today)).toEqual({ title: "Llamar a Marta", due_on: today, priority: 2 });
    expect(parseQuickCapture("Entregar práctica mañana", today).due_on).toBe("2026-12-17");
    expect(parseQuickCapture("Repasar pasado mañana", today).due_on).toBe("2026-12-18");
  });
  it("entiende días de la semana (próxima ocurrencia)", () => {
    expect(parseQuickCapture("Laboratorio el viernes", today)).toMatchObject({ title: "Laboratorio", due_on: "2026-12-18" });
    expect(parseQuickCapture("Tutoría miércoles", today).due_on).toBe("2026-12-23");
  });
  it("entiende fechas d/m y pasa al año siguiente si ya pasó", () => {
    expect(parseQuickCapture("Examen 20/12", today).due_on).toBe("2026-12-20");
    expect(parseQuickCapture("Matrícula 10/1", today).due_on).toBe("2027-01-10");
  });
  it("! o urgente = prioridad alta", () => {
    expect(parseQuickCapture("Pagar tasas !", today)).toMatchObject({ title: "Pagar tasas", priority: 3 });
    expect(parseQuickCapture("urgente imprimir TFG", today)).toMatchObject({ title: "imprimir TFG", priority: 3 });
  });
  it("sin pistas: solo título", () => {
    expect(parseQuickCapture("Comprar fruta", today)).toEqual({ title: "Comprar fruta", due_on: null, priority: 2 });
  });
});

describe("repetición de tareas", () => {
  it("diaria, semanal y mensual", () => {
    expect(nextOccurrence("2026-12-16", { freq: "daily" })).toBe("2026-12-17");
    expect(nextOccurrence("2026-12-16", { freq: "weekly", weekdays: [0, 2] })).toBe("2026-12-21");
    expect(nextOccurrence("2026-12-16", { freq: "weekly", weekdays: [] })).toBe("2026-12-23");
    expect(nextOccurrence("2027-01-31", { freq: "monthly" })).toBe("2027-02-28");
    expect(nextOccurrence("2026-12-05", { freq: "monthly" })).toBe("2027-01-05");
  });
});

describe("detección de crisis", () => {
  it("detecta expresiones de riesgo con o sin tildes", () => {
    expect(detectCrisis("A veces pienso en quitarme la vida")).toBe(true);
    expect(detectCrisis("No quiero seguir viviendo así")).toBe(true);
    expect(detectCrisis("me quiero hacer daño")).toBe(true);
    expect(detectCrisis("Tengo ganas de hacerme daño")).toBe(true);
    expect(detectCrisis("SUICIDIO")).toBe(true);
  });
  it("no salta con texto normal", () => {
    expect(detectCrisis("Hoy he dormido fatal y el examen me agobia")).toBe(false);
    expect(detectCrisis("")).toBe(false);
    expect(detectCrisis(null)).toBe(false);
  });
});
