import { describe, expect, it } from "vitest";
import { ageOn, checkAge } from "@/lib/domain/age";

describe("ageOn", () => {
  it("cuenta el cumpleaños como cumplido ese mismo día", () => {
    expect(ageOn("2012-12-19", "2026-12-19")).toBe(14);
    expect(ageOn("2012-12-20", "2026-12-19")).toBe(13);
  });
  it("maneja los nacidos un 29 de febrero", () => {
    expect(ageOn("2008-02-29", "2026-02-28")).toBe(17);
    expect(ageOn("2008-02-29", "2026-03-01")).toBe(18);
  });
});

describe("checkAge", () => {
  const today = "2026-12-19";
  it("pide tutor a menores de 14", () => {
    expect(checkAge("2013-01-01", today)).toEqual({ ok: true, age: 13, needsGuardian: true });
  });
  it("no pide tutor con 14 o más", () => {
    expect(checkAge("2012-12-19", today)).toEqual({ ok: true, age: 14, needsGuardian: false });
    expect(checkAge("2000-05-10", today)).toMatchObject({ ok: true, needsGuardian: false });
  });
  it("admite cualquier edad infantil (con tutor)", () => {
    expect(checkAge("2019-06-01", today)).toMatchObject({ ok: true, age: 7, needsGuardian: true });
  });
  it("rechaza fechas inválidas, futuras o absurdas", () => {
    expect(checkAge("2010-02-30", today)).toEqual({ ok: false, reason: "invalid" });
    expect(checkAge("19-01-2010", today)).toEqual({ ok: false, reason: "invalid" });
    expect(checkAge("2027-01-01", today)).toEqual({ ok: false, reason: "future" });
    expect(checkAge("1890-01-01", today)).toEqual({ ok: false, reason: "too_old" });
  });
});
