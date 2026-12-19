import "server-only";
import { NextResponse } from "next/server";
import type { z } from "zod";
import { getProfile, getUser, isReady, type Profile } from "@/lib/auth/session";
import { isPro } from "@/lib/auth/plan";
import { createClient } from "@/lib/supabase/server";
import { aiMode } from "./client";
import type { AiFailure } from "./client";

export type AiErrorCode =
  | "unauthenticated" | "not_ready" | "no_pro" | "no_consent" | "too_large" | "invalid"
  | "quota_daily" | "quota_minute" | "ai_unavailable" | "ai_refused" | "ai_busy" | "ai_failed" | "not_found";

const STATUS: Record<AiErrorCode, number> = {
  unauthenticated: 401, not_ready: 403, no_pro: 402, no_consent: 403, too_large: 413, invalid: 400,
  quota_daily: 429, quota_minute: 429, ai_unavailable: 503, ai_refused: 422, ai_busy: 503, ai_failed: 502, not_found: 404,
};

export const aiError = (code: AiErrorCode) =>
  NextResponse.json({ error: code }, { status: STATUS[code], headers: { "Cache-Control": "no-store" } });

export const fromFailure = (f: AiFailure) =>
  aiError(f === "unavailable" ? "ai_unavailable" : f === "refused" ? "ai_refused" : f === "busy" ? "ai_busy" : "ai_failed");

const MAX_BODY = 8_000; // bytes: las rutas reciben ids y textos cortos

/**
 * Comprobaciones comunes de las rutas de IA, en este orden:
 * sesión → cuenta lista → Pro → consentimiento de IA → tamaño y validación → disponibilidad → cuota.
 */
export async function guardAi<S extends z.ZodType>(req: Request, schema: S): Promise<
  | { ok: true; input: z.infer<S>; profile: Profile; userId: string; supabase: Awaited<ReturnType<typeof createClient>> }
  | { ok: false; response: NextResponse }
> {
  const user = await getUser();
  if (!user) return { ok: false, response: aiError("unauthenticated") };
  const profile = await getProfile();
  if (!isReady(profile)) return { ok: false, response: aiError("not_ready") };
  if (!(await isPro())) return { ok: false, response: aiError("no_pro") };
  if (!profile.ai_consent_at) return { ok: false, response: aiError("no_consent") };

  const len = Number(req.headers.get("content-length") ?? 0);
  if (len > MAX_BODY) return { ok: false, response: aiError("too_large") };
  const raw = await req.text();
  if (raw.length > MAX_BODY) return { ok: false, response: aiError("too_large") };
  let json: unknown;
  try {
    json = raw ? JSON.parse(raw) : {};
  } catch {
    return { ok: false, response: aiError("invalid") };
  }
  const parsed = schema.safeParse(json);
  if (!parsed.success) return { ok: false, response: aiError("invalid") };

  if (aiMode() === "off") return { ok: false, response: aiError("ai_unavailable") };

  const supabase = await createClient();
  const { data: quota, error } = await supabase.rpc("consume_ai_quota", {
    daily_limit: Number(process.env.AI_DAILY_LIMIT ?? 20),
    per_minute: Number(process.env.AI_PER_MINUTE ?? 5),
  });
  if (error) return { ok: false, response: aiError("ai_failed") };
  if (quota === "daily") return { ok: false, response: aiError("quota_daily") };
  if (quota === "minute") return { ok: false, response: aiError("quota_minute") };

  return { ok: true, input: parsed.data, profile, userId: user.id, supabase };
}

export const json = (data: unknown) => NextResponse.json(data, { headers: { "Cache-Control": "no-store" } });
