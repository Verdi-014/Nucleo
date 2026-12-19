"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import { log } from "@/lib/log";

export type SaveState = { ok?: boolean; error?: string; at?: number };

const num = (min: number, max: number) => z.coerce.number().int().min(min).max(max);

const preferencesSchema = z.object({
  displayName: z.string().trim().max(60),
  theme: z.enum(["system", "light", "dark"]),
  reducedMotion: z.preprocess((v) => v === "on", z.boolean()),
  locale: z.enum(["es", "en"]),
  pomodoroWork: num(5, 90),
  pomodoroBreak: num(1, 30),
});

export async function savePreferences(_prev: SaveState, fd: FormData): Promise<SaveState> {
  const parsed = preferencesSchema.safeParse({
    displayName: fd.get("displayName") ?? "",
    theme: fd.get("theme"),
    reducedMotion: fd.get("reducedMotion"),
    locale: fd.get("locale"),
    pomodoroWork: fd.get("pomodoroWork"),
    pomodoroBreak: fd.get("pomodoroBreak"),
  });
  if (!parsed.success) return { error: "invalid" };
  const { supabase, user } = await requireUser();
  const d = parsed.data;
  const { error } = await supabase
    .from("profiles")
    .update({
      display_name: d.displayName || null,
      theme: d.theme,
      reduced_motion: d.reducedMotion,
      locale: d.locale,
      pomodoro_work_min: d.pomodoroWork,
      pomodoro_break_min: d.pomodoroBreak,
    })
    .eq("id", user.id);
  if (error) {
    log.error("profile.save_failed", error);
    return { error: "generic" };
  }
  (await cookies()).set("NEXT_LOCALE", d.locale, { path: "/", maxAge: 31536000, sameSite: "lax" });
  revalidatePath("/", "layout");
  return { ok: true, at: Date.now() };
}

const goalsSchema = z.object({
  studyHours: num(0, 80),
  activeBreaks: num(0, 50),
  sleepHours: z.coerce.number().min(4).max(12),
  freeMinutes: z.array(num(0, 960)).length(7),
});

export async function saveGoals(_prev: SaveState, fd: FormData): Promise<SaveState> {
  const parsed = goalsSchema.safeParse({
    studyHours: fd.get("studyHours"),
    activeBreaks: fd.get("activeBreaks"),
    sleepHours: fd.get("sleepHours"),
    freeMinutes: Array.from({ length: 7 }, (_, i) => fd.get(`free${i}`)),
  });
  if (!parsed.success) return { error: "invalid" };
  const { supabase, user } = await requireUser();
  const { studyHours, activeBreaks, sleepHours, freeMinutes } = parsed.data;
  const { error } = await supabase
    .from("profiles")
    .update({ weekly_goals: { studyHours, activeBreaks, sleepHours }, free_minutes: freeMinutes })
    .eq("id", user.id);
  if (error) {
    log.error("profile.goals_failed", error);
    return { error: "generic" };
  }
  revalidatePath("/perfil");
  return { ok: true, at: Date.now() };
}

/** Consentimiento específico para enviar contenido a la IA (Anthropic) al usar funciones Pro. */
export async function setAiConsent(enabled: boolean): Promise<SaveState> {
  if (typeof enabled !== "boolean") return { error: "invalid" };
  const { supabase, user } = await requireUser();
  const { error } = await supabase.from("profiles").update({ ai_consent_at: enabled ? new Date().toISOString() : null }).eq("id", user.id);
  if (error) {
    log.error("profile.ai_consent_failed", error);
    return { error: "generic" };
  }
  revalidatePath("/", "layout");
  return { ok: true, at: Date.now() };
}
