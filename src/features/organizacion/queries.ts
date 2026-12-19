import "server-only";
import { createClient } from "@/lib/supabase/server";
import { addDays, weekDates, weekdayIndex } from "@/lib/domain/dates";
import { weekLoad } from "@/lib/domain/overload";
import type { Recurrence } from "@/lib/domain/recurrence";

export type Task = {
  id: string;
  parent_id: string | null;
  title: string;
  notes: string | null;
  priority: 1 | 2 | 3;
  due_on: string | null;
  estimated_min: number | null;
  subject_id: string | null;
  status: "inbox" | "todo" | "done";
  completed_at: string | null;
  recurrence: Recurrence | null;
  pinned_on: string | null;
};
export type TaskWithSubs = Task & { subtasks: Task[] };

const COLS = "id, parent_id, title, notes, priority, due_on, estimated_min, subject_id, status, completed_at, recurrence, pinned_on";
/** Minutos por defecto si una tarea no tiene estimación. */
export const DEFAULT_TASK_MIN = 30;

function nest(rows: Task[]): TaskWithSubs[] {
  const subs = new Map<string, Task[]>();
  for (const r of rows) if (r.parent_id) subs.set(r.parent_id, [...(subs.get(r.parent_id) ?? []), r]);
  return rows.filter((r) => !r.parent_id).map((r) => ({ ...r, subtasks: subs.get(r.id) ?? [] }));
}

export const sortTasks = (today: string) => (a: Task, b: Task) => {
  const pa = a.pinned_on === today ? 0 : 1, pb = b.pinned_on === today ? 0 : 1;
  if (pa !== pb) return pa - pb;
  const da = a.due_on ?? "9999", db = b.due_on ?? "9999";
  if (da !== db) return da < db ? -1 : 1;
  return b.priority - a.priority;
};

export type TaskFilter = "pendientes" | "bandeja" | "hechas";

/** Tareas (con subtareas) según filtro. Las hechas: solo las últimas 30 días. */
export async function getTasks(filter: TaskFilter, today: string, subjectId?: string) {
  const supabase = await createClient();
  let q = supabase.from("tasks").select(COLS).limit(500);
  if (filter === "hechas") q = q.eq("status", "done").gte("completed_at", new Date(Date.now() - 30 * 86_400_000).toISOString());
  if (subjectId) q = q.eq("subject_id", subjectId);
  const { data } = await q;
  let rows = (data ?? []) as Task[];
  // Las subtareas se muestran siempre con su tarea madre, sea cual sea su estado
  if (filter !== "hechas") {
    const parents = rows.filter((r) => !r.parent_id && (filter === "bandeja" ? r.status === "inbox" : r.status === "todo"));
    const ids = new Set(parents.map((p) => p.id));
    rows = [...parents, ...rows.filter((r) => r.parent_id && ids.has(r.parent_id))];
  }
  const tasks = nest(rows);
  return filter === "hechas"
    ? tasks.sort((a, b) => (b.completed_at ?? "").localeCompare(a.completed_at ?? ""))
    : tasks.sort(sortTasks(today));
}

export async function getInboxCount() {
  const supabase = await createClient();
  const { count } = await supabase.from("tasks").select("id", { count: "exact", head: true }).eq("status", "inbox").is("parent_id", null);
  return count ?? 0;
}

type Slot = { weekday: number; start: string; end: string; room?: string };

/** Datos de una semana: tareas, bloques de estudio, clases y carga frente a tiempo libre. */
export async function getWeek(anyDate: string, freeMinutes: number[]) {
  const supabase = await createClient();
  const dates = weekDates(anyDate);
  const from = dates[0], to = addDays(dates[6], 1);
  const [tasks, blocks, subjects] = await Promise.all([
    supabase.from("tasks").select(COLS).is("parent_id", null).neq("status", "inbox").gte("due_on", from).lt("due_on", to),
    supabase.from("study_blocks").select("id, date, minutes, topic, done, subject_id").gte("date", from).lt("date", to),
    supabase.from("subjects").select("id, name, color, schedule").eq("archived", false),
  ]);
  const taskRows = (tasks.data ?? []) as Task[];
  const blockRows = blocks.data ?? [];
  const subj = subjects.data ?? [];
  const load = weekLoad(anyDate, [
    ...taskRows.filter((t) => t.status !== "done").map((t) => ({ date: t.due_on, minutes: t.estimated_min ?? DEFAULT_TASK_MIN })),
    ...blockRows.filter((b) => !b.done).map((b) => ({ date: b.date as string, minutes: b.minutes as number })),
  ], freeMinutes);
  const days = dates.map((date, i) => ({
    date,
    planned: load.days[i].planned,
    free: load.days[i].free,
    tasks: taskRows.filter((t) => t.due_on === date).sort(sortTasks(date)),
    blocks: blockRows.filter((b) => b.date === date),
    classes: subj.flatMap((s) =>
      ((s.schedule as Slot[] | null) ?? [])
        .filter((sl) => sl.weekday === weekdayIndex(date))
        .map((sl) => ({ ...sl, name: s.name as string, color: s.color as string })),
    ).sort((a, b) => a.start.localeCompare(b.start)),
  }));
  return { dates, days, load, subjects: subj.map((s) => ({ id: s.id as string, name: s.name as string, color: s.color as string })) };
}
