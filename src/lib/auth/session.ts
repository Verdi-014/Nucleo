import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type Profile = {
  id: string;
  display_name: string | null;
  birthdate: string | null;
  timezone: string;
  locale: "es" | "en";
  theme: "system" | "light" | "dark";
  reduced_motion: boolean;
  pomodoro_work_min: number;
  pomodoro_break_min: number;
  free_minutes: number[];
  weekly_goals: { studyHours: number; activeBreaks: number; sleepHours: number };
  terms_accepted_at: string | null;
  health_data_consent_at: string | null;
  ai_consent_at: string | null;
  consent_status: "not_required" | "pending" | "granted";
  guardian_email: string | null;
};

/** Usuario autenticado (validado contra Supabase Auth) o null. Cacheado por petición. */
export const getUser = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  return data.user ?? null;
});

export const getProfile = cache(async (): Promise<Profile | null> => {
  const user = await getUser();
  if (!user) return null;
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("*").eq("id", user.id).single();
  return (data as Profile | null) ?? null;
});

/** Para páginas privadas: exige sesión, perfil completo y consentimiento parental si aplica. */
export async function requireReadyUser() {
  const user = await getUser();
  if (!user) redirect("/entrar");
  const profile = await getProfile();
  if (!profile || !profile.birthdate || !profile.terms_accepted_at || !profile.health_data_consent_at) {
    redirect("/completar-perfil");
  }
  if (profile.consent_status === "pending") redirect("/pendiente-tutor");
  return { user, profile };
}

export const isReady = (p: Profile | null): p is Profile =>
  !!p && !!p.birthdate && !!p.terms_accepted_at && !!p.health_data_consent_at && p.consent_status !== "pending";

/**
 * Para Server Actions y rutas: exige sesión y una cuenta lista (perfil completo y,
 * si es menor, consentimiento del tutor). Devuelve el cliente ya creado.
 */
export async function requireUser() {
  const user = await getUser();
  if (!user) throw new Error("UNAUTHENTICATED");
  if (!isReady(await getProfile())) throw new Error("ACCOUNT_NOT_READY");
  const supabase = await createClient();
  return { user, supabase };
}
