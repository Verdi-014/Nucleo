import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Waves } from "lucide-react";

export async function HighLoadBanner() {
  const t = await getTranslations("wellness.highLoad");
  return (
    <div role="status" className="flex items-start gap-3 rounded-[var(--radius-card)] border border-accent/40 bg-accent-soft p-4 text-sm">
      <Waves className="mt-0.5 size-5 shrink-0 text-accent" strokeWidth={1.75} aria-hidden />
      <div className="flex flex-col gap-1">
        <p className="font-medium">{t("title")}</p>
        <p>{t("body")}</p>
        <p className="flex flex-wrap gap-x-4">
          <Link href="/bienestar/respiracion" className="text-accent underline">{t("breathe")}</Link>
          <Link href="/organizacion" className="text-accent underline">{t("review")}</Link>
          <Link href="/ayuda" className="text-accent underline">{t("help")}</Link>
        </p>
      </div>
    </div>
  );
}
