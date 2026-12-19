import "server-only";

/**
 * Logger mínimo. Regla de privacidad: NUNCA registrar cuerpos de petición, notas,
 * check-ins ni ningún dato de salud. Solo eventos y metadatos no sensibles.
 */
const SENSITIVE = /(note|body|mood|stress|energy|sleep|journal|diario|text|content|prompt|email|password|token)/i;

type Meta = Record<string, string | number | boolean | null | undefined>;

function redact(meta?: Meta): Meta | undefined {
  if (!meta) return undefined;
  return Object.fromEntries(
    Object.entries(meta).map(([k, v]) => [k, SENSITIVE.test(k) ? "[redactado]" : v]),
  );
}

export const log = {
  info: (event: string, meta?: Meta) => console.info(`[nucleo] ${event}`, redact(meta) ?? ""),
  warn: (event: string, meta?: Meta) => console.warn(`[nucleo] ${event}`, redact(meta) ?? ""),
  error: (event: string, err?: unknown, meta?: Meta) =>
    console.error(
      `[nucleo] ${event}`,
      err instanceof Error ? `${err.name}: ${err.message}` : "",
      redact(meta) ?? "",
    ),
};
