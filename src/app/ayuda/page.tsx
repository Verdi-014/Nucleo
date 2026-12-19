import { getTranslations } from "next-intl/server";
import { Phone } from "lucide-react";
import { PublicShell } from "@/components/public-shell";
import { Alert } from "@/components/ui/card";

export const metadata = { title: "Recursos de ayuda" };

// Teléfonos de apoyo en España. Verificar antes de cada publicación.
const RESOURCES = [
  { key: "emergency", number: "112" },
  { key: "suicide", number: "024" },
  { key: "esperanza", number: "717 003 717" },
  { key: "anar", number: "900 20 20 10" },
  { key: "violencia", number: "016" },
] as const;

export default async function HelpPage() {
  const t = await getTranslations("help");
  return (
    <PublicShell>
      <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
      <p className="mt-3 text-[15px] leading-relaxed">{t("intro")}</p>
      <ul className="mt-6 flex flex-col gap-3">
        {RESOURCES.map(({ key, number }) => (
          <li key={key} className="flex items-center justify-between gap-4 rounded-[var(--radius-card)] border border-border bg-surface p-4">
            <div>
              <p className="font-medium">{t(key)}</p>
              <p className="text-sm text-muted">{t(`${key}Desc`)}</p>
            </div>
            <a
              href={`tel:${number.replace(/\s/g, "")}`}
              aria-label={t("call", { number })}
              className="flex shrink-0 items-center gap-2 rounded-lg border border-accent px-3 py-2 font-semibold text-accent hover:bg-accent-soft"
            >
              <Phone className="size-4" strokeWidth={1.75} aria-hidden />
              {number}
            </a>
          </li>
        ))}
        <li className="rounded-[var(--radius-card)] border border-border bg-surface p-4">
          <p className="font-medium">{t("uni")}</p>
          <p className="text-sm text-muted">{t("uniDesc")}</p>
        </li>
      </ul>
      <Alert className="mt-6">{t("disclaimer")}</Alert>
    </PublicShell>
  );
}
