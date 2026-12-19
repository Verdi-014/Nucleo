import type { z } from "zod";

/** Resultado estándar de una Server Action con formulario. `error` es una clave de errors.* */
export type ActionResult = { ok?: boolean; error?: string; at?: number; data?: unknown };

export const ok = (data?: unknown): ActionResult => ({ ok: true, at: Date.now(), data });
export const fail = (error = "generic"): ActionResult => ({ error, at: Date.now() });

/** Convierte FormData en objeto (campos repetidos → array) y valida con zod. */
export function parseForm<T extends z.ZodType>(schema: T, fd: FormData): z.infer<T> | null {
  const obj: Record<string, unknown> = {};
  for (const [k, v] of fd.entries()) {
    if (k.startsWith("$ACTION")) continue;
    if (k in obj) obj[k] = Array.isArray(obj[k]) ? [...(obj[k] as unknown[]), v] : [obj[k], v];
    else obj[k] = v;
  }
  const r = schema.safeParse(obj);
  return r.success ? r.data : null;
}

/** Helpers de zod para campos de formulario */
export const emptyToNull = (v: unknown) => (v === "" || v === undefined ? null : v);
