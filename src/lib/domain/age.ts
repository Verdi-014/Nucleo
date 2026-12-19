/** Edad de consentimiento digital en España (art. 7 LOPDGDD). */
export const SPAIN_DIGITAL_CONSENT_AGE = 14;
/** Límite razonable para descartar fechas absurdas. */
export const MAX_AGE = 120;

/** Edad cumplida en años a fecha `today` (ambas como YYYY-MM-DD o Date). */
export function ageOn(birthdate: string | Date, today: string | Date = new Date()): number {
  const b = toParts(birthdate);
  const t = toParts(today);
  let age = t.y - b.y;
  if (t.m < b.m || (t.m === b.m && t.d < b.d)) age -= 1;
  return age;
}

export type AgeCheck =
  | { ok: true; age: number; needsGuardian: boolean }
  | { ok: false; reason: "invalid" | "future" | "too_old" };

export function checkAge(birthdate: string, today: string | Date = new Date()): AgeCheck {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(birthdate)) return { ok: false, reason: "invalid" };
  const parts = toParts(birthdate);
  const probe = new Date(Date.UTC(parts.y, parts.m - 1, parts.d));
  if (
    probe.getUTCFullYear() !== parts.y ||
    probe.getUTCMonth() !== parts.m - 1 ||
    probe.getUTCDate() !== parts.d
  ) {
    return { ok: false, reason: "invalid" };
  }
  const age = ageOn(birthdate, today);
  if (age < 0) return { ok: false, reason: "future" };
  if (age > MAX_AGE) return { ok: false, reason: "too_old" };
  return { ok: true, age, needsGuardian: age < SPAIN_DIGITAL_CONSENT_AGE };
}

function toParts(v: string | Date) {
  if (typeof v === "string") {
    const [y, m, d] = v.slice(0, 10).split("-").map(Number);
    return { y, m, d };
  }
  return { y: v.getFullYear(), m: v.getMonth() + 1, d: v.getDate() };
}
