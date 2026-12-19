import { runStructured } from "@/lib/ai/client";
import { aiError, fromFailure, guardAi, json } from "@/lib/ai/guard";
import { STUDY_PLAN_SYSTEM } from "@/lib/ai/prompts";
import { studyPlanInput, studyPlanOutput } from "@/lib/ai/schemas";
import { mockStudyPlan } from "@/lib/ai/mock";
import { addDays, diffDays, todayISO, weekdayIndex } from "@/lib/domain/dates";

/** Propuesta de plan de estudio a partir de un examen y del tiempo libre real. */
export async function POST(req: Request) {
  const g = await guardAi(req, studyPlanInput);
  if (!g.ok) return g.response;
  const today = todayISO(g.profile.timezone);
  const { data: exam } = await g.supabase.from("assessments").select("id, title, due_on, subjects(name)").eq("id", g.input.assessmentId).maybeSingle();
  if (!exam || exam.due_on <= today) return aiError("not_found");
  const days = Math.min(diffDays(today, exam.due_on), 60);

  // Capacidad por día = tiempo libre del perfil − tareas y bloques ya previstos (excepto los de este examen).
  const end = addDays(today, days);
  const [tasks, blocks] = await Promise.all([
    g.supabase.from("tasks").select("due_on, estimated_min").neq("status", "done").gte("due_on", today).lt("due_on", end),
    g.supabase.from("study_blocks").select("date, minutes, assessment_id, done").gte("date", today).lt("date", end),
  ]);
  const used: Record<string, number> = {};
  for (const t of tasks.data ?? []) if (t.due_on) used[t.due_on] = (used[t.due_on] ?? 0) + (t.estimated_min ?? 30);
  for (const b of blocks.data ?? []) if (b.assessment_id !== exam.id && !b.done) used[b.date] = (used[b.date] ?? 0) + b.minutes;
  const capacity = Array.from({ length: days }, (_, i) => {
    const date = addDays(today, i);
    const free = g.profile.free_minutes[weekdayIndex(date)] ?? 0;
    return { date, minutes: Math.max(0, Math.min(240, free - (used[date] ?? 0))) };
  }).filter((d) => d.minutes >= 15);
  if (!capacity.length) return json({ blocks: [], advice: "", shortfall: Math.round(g.input.hours * 60) });

  const subject = (Array.isArray(exam.subjects) ? exam.subjects[0] : exam.subjects) as { name: string } | null;
  const user = [
    `Hoy: ${today}. Examen: «${subject?.name ?? ""} · ${exam.title}» el ${exam.due_on}.`,
    `Horas totales de repaso: ${g.input.hours}.`,
    g.input.topics ? `<temas>\n${g.input.topics}\n</temas>` : "Sin lista de temas.",
    `Días disponibles (fecha: minutos máximos):\n${capacity.map((c) => `${c.date}: ${c.minutes}`).join("\n")}`,
  ].join("\n\n");

  const r = await runStructured({ tier: "smart", effort: "medium", system: STUDY_PLAN_SYSTEM, user, schema: studyPlanOutput, maxTokens: 6000, mock: () => mockStudyPlan(capacity, g.input.hours) });
  if (!r.ok) return fromFailure(r.error);

  // La IA propone; aquí se garantiza que respeta fechas y capacidad.
  const cap = new Map(capacity.map((c) => [c.date, c.minutes]));
  const out: { date: string; minutes: number; topic: string }[] = [];
  for (const b of r.data.blocks) {
    const left = cap.get(b.date);
    if (left == null) continue;
    const minutes = Math.floor(Math.min(b.minutes, left, 240) / 5) * 5;
    if (minutes < 5) continue;
    cap.set(b.date, left - minutes);
    out.push({ date: b.date, minutes, topic: b.topic.trim().slice(0, 120) || "Repaso" });
  }
  out.sort((a, b) => a.date.localeCompare(b.date));
  const planned = out.reduce((s, b) => s + b.minutes, 0);
  return json({ blocks: out.slice(0, 60), advice: r.data.advice.slice(0, 300), shortfall: Math.max(0, Math.round(g.input.hours * 60) - planned) });
}
