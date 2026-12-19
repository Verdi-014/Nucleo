import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Info } from "lucide-react";
import { SubNav } from "@/components/nav/sub-nav";

export default async function WellnessLayout({ children }: { children: React.ReactNode }) {
  const t = await getTranslations("wellness");
  return (
    <>
      <h1 className="mb-4 text-2xl font-semibold tracking-tight">{t("nav.title")}</h1>
      <SubNav
        label={t("nav.title")}
        items={[
          { href: "/bienestar", label: t("nav.summary"), exact: true },
          { href: "/bienestar/fisico", label: t("nav.physical") },
          { href: "/bienestar/mental", label: t("nav.mental") },
          { href: "/bienestar/respiracion", label: t("nav.breathing") },
          { href: "/bienestar/pausas", label: t("nav.breaks") },
          { href: "/bienestar/diario", label: t("nav.journal") },
        ]}
      />
      <p className="mb-5 flex items-start gap-2 rounded-lg border border-border bg-surface-2 px-3 py-2.5 text-xs text-muted" role="note">
        <Info className="mt-px size-3.5 shrink-0" aria-hidden />
        <span>
          {t("disclaimer")} <Link href="/ayuda" className="text-accent underline">{t("helpLink")}</Link>
        </span>
      </p>
      {children}
    </>
  );
}
