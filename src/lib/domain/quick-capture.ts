import { addDays, weekdayIndex } from "./dates";

export type Captured = { title: string; due_on: string | null; priority: 1 | 2 | 3 };

const WEEKDAYS = ["lunes", "martes", "miercoles", "jueves", "viernes", "sabado", "domingo"];
const strip = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/**
 * Captura rápida determinista (sin IA):
 *  "hoy", "mañana", "pasado mañana", "el viernes" / "viernes", "15/1" → fecha
 *  "!" o "!!" al final o "urgente" → prioridad alta
 */
export function parseQuickCapture(input: string, today: string): Captured {
  let text = input.trim().replace(/\s+/g, " ");
  let due: string | null = null;
  let priority: 1 | 2 | 3 = 2;

  const take = (re: RegExp) => {
    const m = strip(text).match(re);
    if (!m || m.index == null) return null;
    text = (text.slice(0, m.index) + text.slice(m.index + m[0].length)).replace(/\s+/g, " ").trim();
    return m;
  };

  if (take(/(^|\s)(!{1,3}|urgente)(?=\s|$)/)) priority = 3;

  if (take(/(^|\s)pasado manana(?=\s|$)/)) due = addDays(today, 2);
  else if (take(/(^|\s)manana(?=\s|$)/)) due = addDays(today, 1);
  else if (take(/(^|\s)hoy(?=\s|$)/)) due = today;
  else {
    const wd = take(new RegExp(`(^|\\s)(el |este |para el )?(${WEEKDAYS.join("|")})(?=\\s|$)`));
    if (wd) {
      const target = WEEKDAYS.indexOf(wd[3]);
      let delta = (target - weekdayIndex(today) + 7) % 7;
      if (delta === 0) delta = 7;
      due = addDays(today, delta);
    } else {
      const dm = take(/(^|\s)(el |para el )?(\d{1,2})\/(\d{1,2})(?=\s|$)/);
      if (dm) {
        const d = Number(dm[3]), m = Number(dm[4]);
        const y = Number(today.slice(0, 4));
        if (m >= 1 && m <= 12 && d >= 1 && d <= 31) {
          let iso = `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
          if (iso < today) iso = `${y + 1}${iso.slice(4)}`;
          due = iso;
        }
      }
    }
  }
  text = text.replace(/^(para|el)\s+/i, "").replace(/\s+(para|el)$/i, "").trim();
  return { title: text || input.trim(), due_on: due, priority };
}
