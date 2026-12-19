/** Utilidades de fechas en formato ISO "YYYY-MM-DD", sin depender de la zona del servidor. */
export const APP_TZ = "Europe/Madrid";

export function todayISO(tz = APP_TZ, now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

const toUTC = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
};
const fromUTC = (ms: number) => new Date(ms).toISOString().slice(0, 10);

export const addDays = (iso: string, n: number) => fromUTC(toUTC(iso) + n * 86_400_000);
/** b - a en días */
export const diffDays = (a: string, b: string) => Math.round((toUTC(b) - toUTC(a)) / 86_400_000);
/** 0 = lunes … 6 = domingo */
export const weekdayIndex = (iso: string) => (new Date(toUTC(iso)).getUTCDay() + 6) % 7;
export const weekStart = (iso: string) => addDays(iso, -weekdayIndex(iso));
export const weekDates = (iso: string) => Array.from({ length: 7 }, (_, i) => addDays(weekStart(iso), i));
export const isSunday = (iso: string) => weekdayIndex(iso) === 6;
export const lastNDays = (iso: string, n: number) => Array.from({ length: n }, (_, i) => addDays(iso, i - n + 1));
