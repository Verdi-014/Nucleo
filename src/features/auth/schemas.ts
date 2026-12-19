import { z } from "zod";

export const TERMS_VERSION = "2026-12";

export const emailSchema = z.string().trim().toLowerCase().email("email").max(254, "email");
export const passwordSchema = z
  .string()
  .min(8, "password")
  .max(72, "password")
  .regex(/[A-Za-z]/, "password")
  .regex(/\d/, "password");
export const birthdateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "birthdate");

const checkbox = z
  .union([z.literal("on"), z.literal("true"), z.null(), z.undefined()])
  .transform((v) => v === "on" || v === "true");

export const consentFields = {
  displayName: z.string().trim().max(60, "name").optional().default(""),
  birthdate: birthdateSchema,
  guardianEmail: z.union([emailSchema, z.literal("")]).optional().default(""),
  acceptTerms: checkbox,
  acceptHealth: checkbox,
};

export const signUpSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  ...consentFields,
});

export const completeProfileSchema = z.object(consentFields);

export const signInSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "password"),
});

/** Evita redirecciones abiertas: solo rutas internas. */
export function safeNext(next: unknown, fallback = "/inicio") {
  return typeof next === "string" && next.startsWith("/") && !next.startsWith("//") ? next : fallback;
}

export type FormState = {
  ok?: boolean;
  /** Clave de traducción del mensaje general (auth.*) */
  message?: string;
  fieldErrors?: Record<string, string>;
  values?: Record<string, string>;
};

export function zodFieldErrors(err: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of err.issues) {
    const k = String(issue.path[0] ?? "form");
    out[k] ??= issue.message;
  }
  return out;
}
