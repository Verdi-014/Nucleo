import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { publicEnv } from "@/lib/env";
import { sendMail } from "@/lib/email";

const TTL_DAYS = 7;

export const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

/** Crea un token de consentimiento parental y envía el correo al tutor. */
export async function requestGuardianConsent(userId: string, guardianEmail: string, childName: string | null) {
  const admin = createAdminClient();
  const token = randomBytes(32).toString("base64url");
  const { error } = await admin.from("parental_consents").insert({
    user_id: userId,
    guardian_email: guardianEmail.toLowerCase(),
    token_hash: hashToken(token),
    expires_at: new Date(Date.now() + TTL_DAYS * 86_400_000).toISOString(),
  });
  if (error) throw error;

  const url = `${publicEnv.siteUrl}/tutor/${token}`;
  const who = childName?.trim() || "Tu hijo o hija";
  return sendMail({
    to: guardianEmail,
    subject: "Núcleo: se necesita tu consentimiento",
    text: `${who} quiere usar Núcleo, una app para organizar los estudios y cuidar el bienestar. Como tiene menos de 14 años, necesitamos tu permiso.\n\nRevisa la información y decide aquí (el enlace caduca en ${TTL_DAYS} días):\n${url}\n\nSi no esperabas este correo, ignóralo y la cuenta no se activará.`,
    html: `<p>${escapeHtml(who)} quiere usar <strong>Núcleo</strong>, una app para organizar los estudios y cuidar el bienestar. Como tiene menos de 14 años, necesitamos tu permiso.</p><p><a href="${url}">Revisar y decidir</a> (caduca en ${TTL_DAYS} días).</p><p>Si no esperabas este correo, ignóralo y la cuenta no se activará.</p>`,
  });
}

/** Última solicitud enviada (para limitar reenvíos). */
export async function lastGuardianRequestAt(userId: string) {
  const admin = createAdminClient();
  const { data } = await admin
    .from("parental_consents")
    .select("created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  return data?.created_at ? new Date(data.created_at) : null;
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}
