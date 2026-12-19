"use server";

import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { publicEnv } from "@/lib/env";
import { checkAge } from "@/lib/domain/age";
import { getProfile, getUser } from "@/lib/auth/session";
import { lastGuardianRequestAt, requestGuardianConsent } from "@/lib/auth/guardian";
import { log } from "@/lib/log";
import {
  TERMS_VERSION,
  completeProfileSchema,
  emailSchema,
  passwordSchema,
  safeNext,
  signInSchema,
  signUpSchema,
  zodFieldErrors,
  type FormState,
} from "./schemas";

const pick = (fd: FormData, keys: string[]) =>
  Object.fromEntries(keys.map((k) => [k, fd.get(k) ?? undefined]));

/** Validación común de edad + consentimientos. Devuelve errores o datos listos. */
function validateConsents(
  data: { birthdate: string; guardianEmail: string; acceptTerms: boolean; acceptHealth: boolean },
  ownEmail: string,
) {
  const fieldErrors: Record<string, string> = {};
  const age = checkAge(data.birthdate);
  if (!age.ok) fieldErrors.birthdate = "birthdate";
  const needsGuardian = age.ok && age.needsGuardian;
  if (needsGuardian) {
    if (!data.guardianEmail) fieldErrors.guardianEmail = "email";
    else if (data.guardianEmail === ownEmail.toLowerCase()) fieldErrors.guardianEmail = "guardianSameEmail";
  }
  if (!data.acceptTerms || !data.acceptHealth) fieldErrors.consents = "consentsRequired";
  return { fieldErrors, needsGuardian };
}

export async function signUp(_prev: FormState, fd: FormData): Promise<FormState> {
  const raw = pick(fd, ["email", "password", "displayName", "birthdate", "guardianEmail", "acceptTerms", "acceptHealth"]);
  const values = { email: String(raw.email ?? ""), displayName: String(raw.displayName ?? ""), birthdate: String(raw.birthdate ?? ""), guardianEmail: String(raw.guardianEmail ?? ""), acceptTerms: String(raw.acceptTerms ?? ""), acceptHealth: String(raw.acceptHealth ?? "") };
  const parsed = signUpSchema.safeParse(raw);
  if (!parsed.success) return { fieldErrors: zodFieldErrors(parsed.error), values };

  const d = parsed.data;
  const { fieldErrors, needsGuardian } = validateConsents(d, d.email);
  if (Object.keys(fieldErrors).length) return { fieldErrors, values };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: d.email,
    password: d.password,
    options: {
      emailRedirectTo: `${publicEnv.siteUrl}/auth/callback?next=/inicio`,
      data: {
        display_name: d.displayName || null,
        birthdate: d.birthdate,
        terms_version: TERMS_VERSION,
        terms_accepted: true,
        health_consent: true,
        guardian_email: needsGuardian ? d.guardianEmail : null,
      },
    },
  });

  if (error) {
    const code = error.code ?? "";
    if (code === "user_already_exists" || code === "email_exists") return { message: "signUp.emailTaken", values };
    if (code === "weak_password") return { fieldErrors: { password: "password" }, values };
    if (code === "over_request_rate_limit" || error.status === 429) return { message: "errors.rateLimited", values };
    log.error("auth.signup_failed", error, { code });
    return { message: "generic", values };
  }

  if (needsGuardian && data.user) {
    try {
      await requestGuardianConsent(data.user.id, d.guardianEmail, d.displayName);
    } catch (e) {
      log.error("guardian.request_failed", e);
    }
  }

  // Si el proyecto exige confirmar el correo, aún no hay sesión.
  if (!data.session) return { ok: true, message: "signUp.checkEmail" };
  redirect(needsGuardian ? "/pendiente-tutor" : "/inicio");
}

export async function signIn(_prev: FormState, fd: FormData): Promise<FormState> {
  const raw = pick(fd, ["email", "password"]);
  const values = { email: String(raw.email ?? "") };
  const parsed = signInSchema.safeParse(raw);
  if (!parsed.success) return { fieldErrors: zodFieldErrors(parsed.error), values };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    if (error.status === 429) return { message: "errors.rateLimited", values };
    return { message: "signIn.invalid", values };
  }
  redirect(safeNext(fd.get("next")));
}

export async function signInWithGoogle(fd: FormData) {
  const supabase = await createClient();
  const next = safeNext(fd.get("next"));
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${publicEnv.siteUrl}/auth/callback?next=${encodeURIComponent(next)}` },
  });
  if (error || !data.url) {
    log.error("auth.oauth_failed", error);
    redirect("/entrar?error=oauth");
  }
  redirect(data.url);
}

export async function forgotPassword(_prev: FormState, fd: FormData): Promise<FormState> {
  const parsed = emailSchema.safeParse(fd.get("email"));
  if (!parsed.success) return { fieldErrors: { email: "email" } };
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data, {
    redirectTo: `${publicEnv.siteUrl}/auth/callback?next=/nueva-contrasena`,
  });
  if (error?.status === 429) return { message: "errors.rateLimited" };
  // Respuesta idéntica exista o no la cuenta (no revelar usuarios).
  return { ok: true, message: "forgot.sent" };
}

export async function resetPassword(_prev: FormState, fd: FormData): Promise<FormState> {
  const parsed = passwordSchema.safeParse(fd.get("password"));
  if (!parsed.success) return { fieldErrors: { password: "password" } };
  const supabase = await createClient();
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) return { message: "reset.expired" };
  const { error } = await supabase.auth.updateUser({ password: parsed.data });
  if (error) {
    if (error.code === "same_password" || error.code === "weak_password") return { fieldErrors: { password: "password" } };
    return { message: "generic" };
  }
  redirect("/inicio");
}

/** Para cuentas de Google: fecha de nacimiento y consentimientos que no tenemos aún. */
export async function completeProfile(_prev: FormState, fd: FormData): Promise<FormState> {
  const user = await getUser();
  if (!user) redirect("/entrar");
  const profile = await getProfile();
  const raw = pick(fd, ["displayName", "birthdate", "guardianEmail", "acceptTerms", "acceptHealth"]);
  const values = { displayName: String(raw.displayName ?? ""), birthdate: String(raw.birthdate ?? ""), guardianEmail: String(raw.guardianEmail ?? ""), acceptTerms: String(raw.acceptTerms ?? ""), acceptHealth: String(raw.acceptHealth ?? "") };
  const parsed = completeProfileSchema.safeParse(raw);
  if (!parsed.success) return { fieldErrors: zodFieldErrors(parsed.error), values };
  const d = parsed.data;
  const { fieldErrors, needsGuardian } = validateConsents(d, user.email ?? "");
  if (Object.keys(fieldErrors).length) return { fieldErrors, values };

  // Campos protegidos: los escribe el servidor. La fecha de nacimiento no se puede
  // cambiar una vez fijada (evita esquivar el consentimiento parental).
  const admin = createAdminClient();
  const now = new Date().toISOString();
  const { error } = await admin
    .from("profiles")
    .update({
      display_name: d.displayName || profile?.display_name || null,
      birthdate: profile?.birthdate ?? d.birthdate,
      terms_version: TERMS_VERSION,
      terms_accepted_at: now,
      health_data_consent_at: now,
      ...(profile?.birthdate
        ? {}
        : {
            consent_status: needsGuardian ? "pending" : "not_required",
            guardian_email: needsGuardian ? d.guardianEmail : null,
          }),
    })
    .eq("id", user.id);
  if (error) {
    log.error("profile.complete_failed", error);
    return { message: "generic", values };
  }
  if (needsGuardian && !profile?.birthdate) {
    await requestGuardianConsent(user.id, d.guardianEmail, d.displayName || profile?.display_name || null).catch((e) =>
      log.error("guardian.request_failed", e),
    );
    redirect("/pendiente-tutor");
  }
  redirect("/inicio");
}

export async function resendGuardianEmail(): Promise<FormState> {
  const user = await getUser();
  if (!user) redirect("/entrar");
  const profile = await getProfile();
  if (!profile || profile.consent_status !== "pending" || !profile.guardian_email) redirect("/inicio");
  const last = await lastGuardianRequestAt(user.id);
  if (last && Date.now() - last.getTime() < 2 * 60_000) return { message: "pending.tooSoon" };
  await requestGuardianConsent(user.id, profile.guardian_email, profile.display_name);
  return { ok: true, message: "pending.resent" };
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/entrar");
}

/** Cambia el idioma (cookie leída por next-intl). */
export async function setLocale(locale: "es" | "en") {
  (await cookies()).set("NEXT_LOCALE", locale === "en" ? "en" : "es", { path: "/", maxAge: 31536000, sameSite: "lax" });
}
