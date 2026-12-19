import Link from "next/link";
import { useTranslations } from "next-intl";
import { LifeBuoy, Phone } from "lucide-react";

/** Se muestra cuando un texto del usuario contiene posibles señales de crisis. */
export function CrisisNotice() {
  const t = useTranslations("crisis");
  return (
    <div role="alert" className="rounded-[var(--radius-card)] border-2 border-accent bg-accent-soft p-4">
      <p className="flex items-center gap-2 font-semibold">
        <LifeBuoy className="size-5 text-accent" strokeWidth={1.75} aria-hidden />
        {t("title")}
      </p>
      <p className="mt-2 text-sm">{t("body")}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <a href="tel:024" className="inline-flex items-center gap-2 rounded-lg bg-accent px-3 py-2 text-sm font-semibold text-accent-fg">
          <Phone className="size-4" aria-hidden /> {t("call024")}
        </a>
        <a href="tel:112" className="inline-flex items-center gap-2 rounded-lg border border-accent px-3 py-2 text-sm font-semibold text-accent">
          <Phone className="size-4" aria-hidden /> 112
        </a>
        <Link href="/ayuda" className="inline-flex items-center rounded-lg px-3 py-2 text-sm text-accent underline">
          {t("more")}
        </Link>
      </div>
    </div>
  );
}
