"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import { nextOccurrence, type Recurrence } from "@/lib/domain/recurrence";
import { todayISO } from "@/lib/domain/dates";
import { log } from "@/lib/log";

const idSchema = z.string().uuid();

/** Marca/desmarca una tarea. Si es repetitiva y se completa, crea la siguiente. */
export async function toggleTask(id: string, done: boolean) {
  if (!idSchema.safeParse(id).success) return;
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
    const from = task.due_on ?? todayISO();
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
  revalidatePath("/", "layout");
}
