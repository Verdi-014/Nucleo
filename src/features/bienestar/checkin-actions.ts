"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser, getProfile } from "@/lib/auth/session";
import { fail, ok, parseForm, emptyToNull, type ActionResult } from "@/lib/actions";
import { todayISO } from "@/lib/domain/dates";
import { detectCrisis } from "@/lib/domain/crisis";
import { log } from "@/lib/log";

const scale = z.preprocess(emptyToNull, z.coerce.number().int().min(1).max(5).nullable());

const checkinSchema = z.object({
  mood: scale.optional(),
  energy: scale.optional(),
  stress: scale.optional(),
  sleep: z.preprocess(emptyToNull, z.coerce.number().min(0).max(16).nullable()).optional(),
  note: z.string().trim().max(500).optional(),
});

/** Check-in (rápido desde Inicio o completo desde Bienestar). Solo actualiza lo enviado. */
export async function saveCheckin(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  const d = parseForm(checkinSchema, fd);
  if (!d) return fail("invalid");
  const { supabase, user } = await requireUser();
  const profile = await getProfile();
  const date = todayISO(profile?.timezone);

  const row: Record<string, unknown> = { user_id: user.id, date };
  if (d.mood !== undefined) row.mood = d.mood;
  if (d.energy !== undefined) row.energy = d.energy;
  if (d.stress !== undefined) row.stress = d.stress;
  if (d.note !== undefined) row.note = d.note || null;

  const { error } = await supabase.from("checkins").upsert(row, { onConflict: "user_id,date" });
  if (error) {
    log.error("checkin.save_failed", error);
    return fail();
  }
  if (d.sleep !== undefined && d.sleep !== null) {
    const { error: e2 } = await supabase
      .from("health_logs")
      .upsert({ user_id: user.id, date, sleep_hours: d.sleep }, { onConflict: "user_id,date" });
    if (e2) log.error("health.sleep_failed", e2);
  }
  revalidatePath("/", "layout");
  // Si la nota contiene señales de riesgo, la interfaz muestra los recursos de ayuda.
  return ok({ crisis: detectCrisis(d.note) });
}
