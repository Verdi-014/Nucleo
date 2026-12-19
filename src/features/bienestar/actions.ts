"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getProfile, requireUser } from "@/lib/auth/session";
import { fail, ok, parseForm, emptyToNull, type ActionResult } from "@/lib/actions";
import { todayISO } from "@/lib/domain/dates";
import { detectCrisis } from "@/lib/domain/crisis";
import { log } from "@/lib/log";
import { MEALS } from "./constants";

const uuid = z.string().uuid();
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const revalidate = () => revalidatePath("/", "layout");
const userToday = async () => todayISO((await getProfile())?.timezone);

// Datos de salud: solo lo necesario, sin registrar valores en logs (log.error solo recibe el error de BD).
const healthSchema = z.object({
  sleep_hours: z.preprocess(emptyToNull, z.coerce.number().min(0).max(16).nullable()),
  water_glasses: z.preprocess(emptyToNull, z.coerce.number().int().min(0).max(30).nullable()),
  movement_min: z.preprocess(emptyToNull, z.coerce.number().int().min(0).max(600).nullable()),
  meals: z.preprocess((v) => (v == null ? [] : Array.isArray(v) ? v : [v]), z.array(z.enum(MEALS))).default([]),
});

export async function saveHealthLog(_p: ActionResult, fd: FormData): Promise<ActionResult> {
  const d = parseForm(healthSchema, fd);
  if (!d) return fail("invalid");
  const { supabase, user } = await requireUser();
  const meals = Object.fromEntries(MEALS.map((m) => [m, d.meals.includes(m)]));
  const { error } = await supabase.from("health_logs").upsert(
    { user_id: user.id, date: await userToday(), sleep_hours: d.sleep_hours, water_glasses: d.water_glasses, movement_min: d.movement_min, meals },
    { onConflict: "user_id,date" },
  );
  if (error) {
    log.error("health.save_failed", error);
    return fail();
  }
  revalidate();
  return ok();
}

/** Suma o resta un vaso de agua al registro de hoy. */
export async function addWater(delta: 1 | -1) {
  if (delta !== 1 && delta !== -1) return;
  const { supabase, user } = await requireUser();
  const date = await userToday();
  const { data } = await supabase.from("health_logs").select("water_glasses").eq("date", date).maybeSingle();
  const next = Math.max(0, Math.min(30, (data?.water_glasses ?? 0) + delta));
  await supabase.from("health_logs").upsert({ user_id: user.id, date, water_glasses: next }, { onConflict: "user_id,date" });
  revalidate();
}

export async function createHabit(_p: ActionResult, fd: FormData): Promise<ActionResult> {
  const name = z.string().trim().min(1).max(60).safeParse(fd.get("name"));
  if (!name.success) return fail("invalid");
  const { supabase } = await requireUser();
  const { count } = await supabase.from("habits").select("id", { count: "exact", head: true }).eq("archived", false);
  if ((count ?? 0) >= 12) return fail("invalid");
  const { error } = await supabase.from("habits").insert({ name: name.data });
  if (error) return fail();
  revalidate();
  return ok();
}

export async function archiveHabit(fd: FormData) {
  const id = uuid.safeParse(fd.get("id"));
  if (!id.success) return;
  const { supabase } = await requireUser();
  await supabase.from("habits").update({ archived: true }).eq("id", id.data);
  revalidate();
}

export async function toggleHabit(habitId: string, date: string, done: boolean) {
  if (!uuid.safeParse(habitId).success || !isoDate.safeParse(date).success) return;
  const today = await userToday();
  if (date > today) return; // no se marcan días futuros
  const { supabase } = await requireUser();
  if (done) await supabase.from("habit_logs").upsert({ habit_id: habitId, date }, { onConflict: "habit_id,date" });
  else await supabase.from("habit_logs").delete().eq("habit_id", habitId).eq("date", date);
  revalidate();
}

/** Registra una sesión de respiración o pausa activa completada. */
export async function logWellnessSession(kind: "breathing" | "active_break", minutes: number): Promise<ActionResult> {
  const p = z.object({ kind: z.enum(["breathing", "active_break"]), minutes: z.number().int().min(1).max(60) }).safeParse({ kind, minutes });
  if (!p.success) return fail("invalid");
  const { supabase } = await requireUser();
  const { error } = await supabase.from("wellness_sessions").insert({ kind: p.data.kind, duration_min: p.data.minutes });
  if (error) return fail();
  revalidate();
  return ok();
}

export async function saveJournal(_p: ActionResult, fd: FormData): Promise<ActionResult> {
  const body = z.string().trim().min(1).max(2000).safeParse(fd.get("body"));
  if (!body.success) return fail("invalid");
  const { supabase } = await requireUser();
  const { error } = await supabase.from("journal_entries").insert({ body: body.data, date: await userToday() });
  if (error) return fail();
  revalidate();
  return ok({ crisis: detectCrisis(body.data) });
}

export async function deleteJournal(fd: FormData) {
  const id = uuid.safeParse(fd.get("id"));
  if (!id.success) return;
  const { supabase } = await requireUser();
  await supabase.from("journal_entries").delete().eq("id", id.data);
  revalidate();
}
