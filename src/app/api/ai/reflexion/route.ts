import { runStructured } from "@/lib/ai/client";
import { fromFailure, guardAi, json, aiError } from "@/lib/ai/guard";
import { REFLECTION_SYSTEM } from "@/lib/ai/prompts";
import { reflectionInput, reflectionOutput } from "@/lib/ai/schemas";
import { mockReflection } from "@/lib/ai/mock";
import { detectCrisis } from "@/lib/domain/crisis";
import { addDays, todayISO } from "@/lib/domain/dates";

/**
 * Reflexión breve sobre el check-in de hoy. Antes de llamar a la IA se aplica la
 * detección determinista de crisis: si salta, se devuelven los recursos de ayuda y no se envía nada.
 */
export async function POST(req: Request) {
  const g = await guardAi(req, reflectionInput);
  if (!g.ok) return g.response;
  const today = todayISO(g.profile.timezone);
  const { data: rows } = await g.supabase.from("checkins").select("date, mood, energy, stress, note").gte("date", addDays(today, -6)).order("date");
  const c = rows?.find((r) => r.date === today);
  if (!c) return aiError("not_found");
  if (detectCrisis(c.note)) return json({ crisis: true, reflection: "", suggestions: [] });

  // Mínimo de datos: valores de hoy, la nota y la media de los últimos días (sin otras notas).
  const prev = (rows ?? []).filter((r) => r.date !== today);
  const avg = (k: "mood" | "stress") => {
    const xs = prev.map((r) => r[k]).filter((x): x is number => x != null);
    return xs.length ? (xs.reduce((a, b) => a + b, 0) / xs.length).toFixed(1) : "sin datos";
  };
  const user = [
    `Check-in de hoy: ánimo ${c.mood ?? "—"}/5, energía ${c.energy ?? "—"}/5, estrés ${c.stress ?? "—"}/5.`,
    `Media de los 6 días anteriores: ánimo ${avg("mood")}, estrés ${avg("stress")}.`,
    c.note ? `<nota>\n${c.note}\n</nota>` : "Sin nota.",
  ].join("\n");

  const r = await runStructured({ tier: "fast", system: REFLECTION_SYSTEM, user, schema: reflectionOutput, maxTokens: 1500, mock: () => mockReflection(c) });
  if (!r.ok) return fromFailure(r.error);
  return json({ crisis: r.data.crisis, reflection: r.data.reflection.slice(0, 800), suggestions: r.data.crisis ? [] : r.data.suggestions.slice(0, 3).map((s) => s.slice(0, 200)) });
}
