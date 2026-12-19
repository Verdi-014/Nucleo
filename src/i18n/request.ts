import { getRequestConfig } from "next-intl/server";
import { cookies } from "next/headers";

export const LOCALES = ["es", "en"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "es";

export default getRequestConfig(async () => {
  const store = await cookies();
  const cookieLocale = store.get("NEXT_LOCALE")?.value;
  const locale: Locale = LOCALES.includes(cookieLocale as Locale)
    ? (cookieLocale as Locale)
    : DEFAULT_LOCALE;

  // Los textos en inglés se completan más adelante; lo que falte cae al español.
  const es = (await import("../../messages/es.json")).default;
  const messages =
    locale === "es" ? es : deepMerge(es, (await import("../../messages/en.json")).default);

  return { locale, messages, timeZone: "Europe/Madrid" };
});

type Dict = { [k: string]: unknown };
function deepMerge(base: Dict, over: Dict): Dict {
  const out: Dict = { ...base };
  for (const [k, v] of Object.entries(over)) {
    out[k] =
      isDict(v) && isDict(base[k])
        ? deepMerge(base[k], v)
        : v;
  }
  return out;
}

function isDict(v: unknown): v is Dict {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}
