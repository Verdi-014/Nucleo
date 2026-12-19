import "server-only";
import { createClient } from "@/lib/supabase/server";
import { addDays, todayISO, weekDates, weekStart } from "@/lib/domain/dates";

export type Subject = {
  id: string;
  name: string;
  color: string;
  teacher: string | null;
  target_grade: number | null;
  schedule: { weekday: number; start: string; end: string; room?: string }[];
};

export type Assessment = {
  id: string;
  subject_id: string;
  kind: "exam" | "assignment" | "quiz" | "other";
  title: string;
  due_on: string;
  weight: number;
  grade: number | null;
  status: "pending" | "done" | "graded";
  is_final: boolean;
};

export async function getSubjects(): Promise<Subject[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("subjects").select("id, name, color, teacher, target_grade, schedule").eq("archived", false).order("name");
  return (data ?? []).map((s) => ({ ...s, target_grade: s.target_grade != null ? Number(s.target_grade) : null })) as Subject[];
}

export async function getAssessments(subjectId?: string): Promise<Assessment[]> {
  const supabase = await createClient();
  let q = supabase.from("assessments").select("id, subject_id, kind, title, due_on, weight, grade, status, is_final").order("due_on");
  if (subjectId) q = q.eq("subject_id", subjectId);
  const { data } = await q;
  return (data ?? []).map((a) => ({ ...a, weight: Number(a.weight), grade: a.grade != null ? Number(a.grade) : null })) as Assessment[];
}

/** Minutos de Pomodoro por asignatura en la semana de `today` (zona del usuario). */
export async function getWeeklyStudyMinutes(tz: string) {
  const supabase = await createClient();
  const today = todayISO(tz);
  const ws = weekStart(today);
  const since = new Date(Date.parse(`${ws}T00:00:00Z`) - 86_400_000).toISOString();
  const { data } = await supabase.from("pomodoro_sessions").select("subject_id, started_at, duration_min").gte("started_at", since);
  const week = new Set(weekDates(today));
  const bySubject = new Map<string | null, number>();
  const byDay = new Map<string, number>();
  for (const p of data ?? []) {
    const day = todayISO(tz, new Date(p.started_at));
    if (!week.has(day)) continue;
    bySubject.set(p.subject_id, (bySubject.get(p.subject_id) ?? 0) + p.duration_min);
    byDay.set(day, (byDay.get(day) ?? 0) + p.duration_min);
  }
  return { bySubject, byDay, week: [...week] };
}

/** Minutos ya comprometidos por fecha (tareas estimadas + bloques de estudio) para los próximos días. */
export async function getCommittedMinutes(from: string, days: number) {
  const supabase = await createClient();
  const to = addDays(from, days);
  const [tasks, blocks] = await Promise.all([
    supabase.from("tasks").select("due_on, estimated_min").neq("status", "done").gte("due_on", from).lt("due_on", to),
    supabase.from("study_blocks").select("date, minutes").gte("date", from).lt("date", to),
  ]);
  const map: Record<string, number> = {};
  for (const t of tasks.data ?? []) if (t.due_on) map[t.due_on] = (map[t.due_on] ?? 0) + (t.estimated_min ?? 30);
  for (const b of blocks.data ?? []) map[b.date] = (map[b.date] ?? 0) + b.minutes;
  return map;
}
