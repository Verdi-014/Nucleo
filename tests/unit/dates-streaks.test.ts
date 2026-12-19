import { describe, expect, it } from "vitest";
import { addDays, diffDays, todayISO, weekStart, weekdayIndex } from "@/lib/domain/dates";
import { computeStreak } from "@/lib/domain/streaks";

describe("dates", () => {
  it("opera con fechas ISO sin desfases de zona horaria", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-03-29", 1)).toBe("2026-03-30"); // cambio de hora en España
    expect(diffDays("2026-12-19", "2026-12-26")).toBe(7);
  });
  it("la semana empieza en lunes", () => {
    expect(weekdayIndex("2026-12-21")).toBe(0); // lunes
    expect(weekdayIndex("2026-12-20")).toBe(6); // domingo
    expect(weekStart("2026-12-20")).toBe("2026-12-14");
  });
  it("calcula hoy en Madrid", () => {
    expect(todayISO("Europe/Madrid", new Date("2026-12-19T23:30:00Z"))).toBe("2026-12-20");
  });
});

describe("computeStreak (sin penalizar el día perdido)", () => {
  const today = "2026-12-19";
  it("cuenta días seguidos", () => {
    expect(computeStreak(["2026-12-17", "2026-12-18", "2026-12-19"], today)).toBe(3);
  });
  it("hoy sin actividad aún no rompe la racha", () => {
    expect(computeStreak(["2026-12-17", "2026-12-18"], today)).toBe(2);
  });
  it("un solo día perdido no la rompe ni resta", () => {
    expect(computeStreak(["2026-12-15", "2026-12-16", "2026-12-18", "2026-12-19"], today)).toBe(4);
  });
  it("dos días seguidos sin actividad la cortan", () => {
    expect(computeStreak(["2026-12-14", "2026-12-15", "2026-12-18", "2026-12-19"], today)).toBe(2);
    expect(computeStreak(["2026-12-16"], today)).toBe(0);
  });
  it("sin actividad = 0", () => {
    expect(computeStreak([], today)).toBe(0);
  });
});
