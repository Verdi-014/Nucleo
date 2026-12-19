import { runStructured } from "@/lib/ai/client";
import { fromFailure, guardAi, json } from "@/lib/ai/guard";
import { CAPTURE_SYSTEM } from "@/lib/ai/prompts";
import { captureInput, captureOutput } from "@/lib/ai/schemas";
import { mockCapture } from "@/lib/ai/mock";
import { todayISO } from "@/lib/domain/dates";

const fmt = (iso: string) => new Intl.DateTimeFormat("es-ES", { weekday: "long", timeZone: "UTC" }).format(new Date(`${iso}T12:00:00Z`));

/** Captura inteligente: texto libre → tareas con fecha. El usuario las revisa antes de guardarlas. */
export async function POST(req: Request) {
  const g = await guardAi(req, captureInput);
  if (!g.ok) return g.response;
  const today = todayISO(g.profile.timezone);
  const user = `Hoy es ${fmt(today)} ${today}.\n<texto>\n${g.input.text}\n</texto>`;
  const r = await runStructured({ tier: "fast", system: CAPTURE_SYSTEM, user, schema: captureOutput, maxTokens: 2000, mock: () => mockCapture(g.input.text, today) });
  if (!r.ok) return fromFailure(r.error);
  const tasks = r.data.tasks
    .map((t) => ({
      title: t.title.trim().slice(0, 200),
      due_on: t.due_on && /^\d{4}-\d{2}-\d{2}$/.test(t.due_on) && t.due_on >= today ? t.due_on : null,
      priority: [1, 2, 3].includes(t.priority) ? t.priority : 2,
      estimated_min: t.estimated_min != null && t.estimated_min > 0 ? Math.min(960, t.estimated_min) : null,
    }))
    .filter((t) => t.title)
    .slice(0, 10);
  return json({ tasks });
}
