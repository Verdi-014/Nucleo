"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getProfile, requireUser } from "@/lib/auth/session";
import { fail, ok, parseForm, emptyToNull, type ActionResult } from "@/lib/actions";
import { nextOccurrence, type Recurrence } from "@/lib/domain/recurrence";
import { parseQuickCapture } from "@/lib/domain/quick-capture";
import { addDays, todayISO, weekStart } from "@/lib/domain/dates";
import { log } from "@/lib/log";

const uuid = z.string().uuid();
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const asArray = (v: unknown) => (v == null ? [] : Array.isArray(v) ? v : [v]);
const revalidate = () => revalidatePath("/", "layout");
const userToday = async () => todayISO((await getProfile())?.timezone);

/** Marca/desmarca una tarea. Si es repetitiva y se completa, crea la siguiente. */
export async function toggleTask(id: string, done: boolean) {
  if (!uuid.safeParse(id).success) return;
  const { supabase } = await requireUser();
  const { data: task, error } = await supabase
    .from("tasks")
    .update({ status: done ? "done" : "todo", completed_at: done ? new Date().toISOString() : null })
    .eq("id", id)
    .select("*")
    .single();
  if (error || !task) {
    log.error("task.toggle_failed", error);
    return;
  }

  if (done && task.recurrence && !task.parent_id) {
    const from = task.due_on ?? (await userToday());
    const next = nextOccurrence(from, task.recurrence as Recurrence);
    // evita duplicar si ya existe la siguiente
    const { count } = await supabase
      .from("tasks")
      .select("id", { count: "exact", head: true })
      .eq("title", task.title)
      .eq("due_on", next)
      .neq("status", "done");
    if (!count) {
      await supabase.from("tasks").insert({
        title: task.title,
        notes: task.notes,
        priority: task.priority,
        due_on: next,
        estimated_min: task.estimated_min,
        subject_id: task.subject_id,
        recurrence: task.recurrence,
        status: "todo",
      });
    }
  }
  revalidate();
}

const taskSchema = z.object({
  id: z.preprocess(emptyToNull, uuid.nullable()).optional(),
  title: z.string().trim().min(1).max(200),
  notes: z.preprocess(emptyToNull, z.string().trim().max(2000).nullable()).optional(),
  priority: z.coerce.number().int().min(1).max(3).default(2),
  due_on: z.preprocess(emptyToNull, isoDate.nullable()),
  estimated_min: z.preprocess(emptyToNull, z.coerce.number().int().min(0).max(960).nullable()),
  subject_id: z.preprocess(emptyToNull, uuid.nullable()),
  freq: z.enum(["none", "daily", "weekly", "monthly"]).default("none"),
  weekdays: z.preprocess(asArray, z.array(z.coerce.number().int().min(0).max(6))).default([]),
});

function toRecurrence(freq: string, weekdays: number[]): Recurrence | null {
  if (freq === "daily") return { freq: "daily" };
  if (freq === "monthly") return { freq: "monthly" };
  if (freq === "weekly") return { freq: "weekly", weekdays: [...new Set(weekdays)].sort() };
  return null;
}

export async function saveTask(_p: ActionResult, fd: FormData): Promise<ActionResult> {
  const d = parseForm(taskSchema, fd);
  if (!d) return fail("invalid");
  const recurrence = toRecurrence(d.freq, d.weekdays);
  // Una tarea repetitiva necesita fecha de partida
  const due_on = d.due_on ?? (recurrence ? await userToday() : null);
  const row = { title: d.title, notes: d.notes ?? null, priority: d.priority, due_on, estimated_min: d.estimated_min, subject_id: d.subject_id, recurrence };
  const { supabase } = await requireUser();
  const { error } = d.id
    ? await supabase.from("tasks").update(row).eq("id", d.id)
    : await supabase.from("tasks").insert({ ...row, status: "todo" });
  if (error) {
    log.error("task.save_failed", error);
    return fail();
  }
  revalidate();
  return ok();
}

export async function deleteTask(fd: FormData) {
  const id = uuid.safeParse(fd.get("id"));
  if (!id.success) return;
  const { supabase } = await requireUser();
  await supabase.from("tasks").delete().eq("id", id.data);
  revalidate();
}

const subSchema = z.object({ parent_id: uuid, title: z.string().trim().min(1).max(200) });

export async function addSubtask(_p: ActionResult, fd: FormData): Promise<ActionResult> {
  const d = parseForm(subSchema, fd);
  if (!d) return fail("invalid");
  const { supabase } = await requireUser();
  const { error } = await supabase.from("tasks").insert({ parent_id: d.parent_id, title: d.title, status: "todo" });
  if (error) return fail();
  revalidate();
  return ok();
}

/** Fija (o quita) una tarea como prioridad de hoy. */
export async function pinTask(fd: FormData) {
  const id = uuid.safeParse(fd.get("id"));
  if (!id.success) return;
  const pin = fd.get("pin") === "1";
  const { supabase } = await requireUser();
  await supabase.from("tasks").update({ pinned_on: pin ? await userToday() : null }).eq("id", id.data);
  revalidate();
}

/** Pasa una tarea de la bandeja a pendientes, opcionalmente con fecha. */
export async function triageTask(fd: FormData) {
  const id = uuid.safeParse(fd.get("id"));
  const when = z.enum(["today", "tomorrow", "week", "none"]).safeParse(fd.get("when"));
  if (!id.success || !when.success) return;
  const today = await userToday();
  const due_on = { today, tomorrow: addDays(today, 1), week: addDays(weekStart(today), 6), none: null }[when.data];
  const { supabase } = await requireUser();
  await supabase.from("tasks").update({ status: "todo", due_on }).eq("id", id.data);
  revalidate();
}

/** Captura rápida: texto libre → tarea con fecha y prioridad deducidas (sin IA). */
export async function quickCapture(_p: ActionResult, fd: FormData): Promise<ActionResult> {
  const text = z.string().trim().min(1).max(200).safeParse(fd.get("text"));
  if (!text.success) return fail("invalid");
  const c = parseQuickCapture(text.data, await userToday());
  const { supabase } = await requireUser();
  const { error } = await supabase.from("tasks").insert({
    title: c.title.slice(0, 200),
    due_on: c.due_on,
    priority: c.priority,
    // Sin fecha va a la bandeja para decidir más tarde
    status: c.due_on ? "todo" : "inbox",
  });
  if (error) return fail();
  revalidate();
  return ok({ title: c.title, due_on: c.due_on });
}

const reviewSchema = z.object({
  week_start: isoDate,
  wentWell: z.string().trim().max(500).default(""),
  change: z.string().trim().max(500).default(""),
  focus: z.string().trim().max(500).default(""),
  planned_min: z.coerce.number().int().min(0).max(100000),
  free_min: z.coerce.number().int().min(0).max(100000),
  overloaded: z.preprocess((v) => v === "1" || v === "true", z.boolean()),
});

export async function saveWeeklyReview(_p: ActionResult, fd: FormData): Promise<ActionResult> {
  const d = parseForm(reviewSchema, fd);
  if (!d) return fail("invalid");
  const { supabase } = await requireUser();
  const { error } = await supabase.from("weekly_reviews").upsert(
    {
      week_start: d.week_start,
      answers: { wentWell: d.wentWell, change: d.change, focus: d.focus },
      planned_min: d.planned_min,
      free_min: d.free_min,
      overloaded: d.overloaded,
    },
    { onConflict: "user_id,week_start" },
  );
  if (error) {
    log.error("review.save_failed", error);
    return fail();
  }
  revalidate();
  return ok();
}

const newTasksSchema = z.array(z.object({
  title: z.string().trim().min(1).max(200),
  due_on: isoDate.nullable(),
  priority: z.number().int().min(1).max(3),
  estimated_min: z.number().int().min(0).max(960).nullable(),
})).min(1).max(10);

/** Guarda las tareas propuestas por la captura inteligente tras revisarlas el usuario. */
export async function createTasks(tasks: z.input<typeof newTasksSchema>): Promise<ActionResult> {
  const p = newTasksSchema.safeParse(tasks);
  if (!p.success) return fail("invalid");
  const { supabase } = await requireUser();
  const { error } = await supabase.from("tasks").insert(p.data.map((t) => ({ ...t, status: t.due_on ? "todo" : "inbox" })));
  if (error) return fail();
  revalidate();
  return ok({ count: p.data.length });
}
