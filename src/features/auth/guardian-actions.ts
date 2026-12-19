"use server";

import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { hashToken } from "@/lib/auth/guardian";
import { log } from "@/lib/log";

async function findValidConsent(token: string) {
  const admin = createAdminClient();
  const { data } = await admin
    .from("parental_consents")
    .select("id, user_id, expires_at, confirmed_at, revoked_at")
    .eq("token_hash", hashToken(token))
    .maybeSingle();
  if (!data || data.confirmed_at || data.revoked_at || new Date(data.expires_at) < new Date()) return null;
  return { admin, consent: data };
}

export async function decideGuardianConsent(fd: FormData) {
  const token = String(fd.get("token") ?? "");
  const decision = fd.get("decision");
  const found = await findValidConsent(token);
  if (!found) redirect(`/tutor/${encodeURIComponent(token)}?r=invalid`);
  const { admin, consent } = found;
  const now = new Date().toISOString();

  if (decision === "accept") {
    await admin.from("parental_consents").update({ confirmed_at: now }).eq("id", consent.id);
    await admin.from("profiles").update({ consent_status: "granted" }).eq("id", consent.user_id);
    log.info("guardian.accepted");
    redirect(`/tutor/${encodeURIComponent(token)}?r=accepted`);
  }
  // Sin consentimiento no se tratan los datos: borramos la cuenta (en cascada).
  await admin.from("parental_consents").update({ revoked_at: now }).eq("id", consent.id);
  const { error } = await admin.auth.admin.deleteUser(consent.user_id);
  if (error) log.error("guardian.delete_failed", error);
  log.info("guardian.rejected");
  redirect(`/tutor/_?r=rejected`);
}

export async function getConsentPreview(token: string) {
  const found = await findValidConsent(token);
  if (!found) return null;
  const { data } = await found.admin.from("profiles").select("display_name").eq("id", found.consent.user_id).single();
  return { name: data?.display_name ?? null };
}
