import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { z } from "zod";
import { log } from "@/lib/log";

/**
 * Cliente de IA, solo en el servidor. La clave nunca llega al navegador.
 * - fast: tareas sencillas (captura, reflexión, flashcards de textos cortos).
 * - smart: solo cuando hace falta (plan de estudio, resumen de apuntes largos).
 * Los nombres de modelo vienen de variables de entorno.
 */
export type Tier = "fast" | "smart";
export const MODELS: Record<Tier, string> = {
  fast: process.env.AI_MODEL_FAST || "claude-haiku-5-5",
  smart: process.env.AI_MODEL_SMART || "claude-opus-5-5",
};

export const aiMode = (): "mock" | "live" | "off" =>
  process.env.AI_MOCK === "1" ? "mock" : process.env.ANTHROPIC_API_KEY ? "live" : "off";

let client: Anthropic | null = null;
const getClient = () => (client ??= new Anthropic({ maxRetries: 2, timeout: 60_000 }));

export type AiFailure = "unavailable" | "refused" | "truncated" | "invalid_output" | "busy";
export type AiResult<T> = { ok: true; data: T } | { ok: false; error: AiFailure };

type RunOptions<S extends z.ZodType> = {
  tier: Tier;
  system: string;
  user: string;
  schema: S;
  maxTokens?: number;
  effort?: "low" | "medium";
  /** Respuesta simulada para desarrollo sin clave (AI_MOCK=1). */
  mock: () => z.infer<S>;
};

/**
 * Llamada con salida estructurada validada con zod.
 * Comprueba stop_reason antes de leer el contenido. Nunca registra el contenido
 * enviado ni recibido (puede contener datos personales o de salud).
 */
export async function runStructured<S extends z.ZodType>(o: RunOptions<S>): Promise<AiResult<z.infer<S>>> {
  const mode = aiMode();
  if (mode === "off") return { ok: false, error: "unavailable" };
  if (mode === "mock") {
    const data = o.schema.safeParse(o.mock());
    return data.success ? { ok: true, data: data.data } : { ok: false, error: "invalid_output" };
  }

  const base = {
    max_tokens: o.maxTokens ?? 4000,
    system: o.system,
    messages: [{ role: "user" as const, content: o.user }],
  };
  try {
    let stopReason: string | null;
    let parsed: unknown;
    if (o.tier === "smart") {
      // Modelo potente: fallback de servidor por si sus clasificadores rechazan la petición.
      const res = await getClient().beta.messages.parse({
        ...base,
        model: MODELS.smart,
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        output_config: { effort: o.effort ?? "medium", format: betaZodOutputFormat(o.schema) },
      });
      stopReason = res.stop_reason;
      parsed = res.parsed_output;
    } else {
      const res = await getClient().messages.parse({
        ...base,
        model: MODELS.fast,
        output_config: { effort: o.effort ?? "low", format: zodOutputFormat(o.schema) },
      });
      stopReason = res.stop_reason;
      parsed = res.parsed_output;
    }
    if (stopReason === "refusal") return { ok: false, error: "refused" };
    if (stopReason === "max_tokens") return { ok: false, error: "truncated" };
    const check = o.schema.safeParse(parsed);
    return check.success ? { ok: true, data: check.data } : { ok: false, error: "invalid_output" };
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError || (e instanceof Anthropic.APIError && (e.status === 529 || e.status === 503))) {
      log.warn("ai.busy", { status: e.status });
      return { ok: false, error: "busy" };
    }
    if (e instanceof Anthropic.APIError) {
      log.error("ai.api_error", undefined, { status: e.status ?? null, type: e.type ?? null });
      return { ok: false, error: "unavailable" };
    }
    log.error("ai.unexpected", undefined, { name: (e as Error)?.name ?? "unknown" });
    return { ok: false, error: "unavailable" };
  }
}
