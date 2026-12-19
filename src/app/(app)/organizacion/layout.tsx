import { getTranslations } from "next-intl/server";
import { SubNav } from "@/components/nav/sub-nav";

export default async function OrgLayout({ children }: { children: React.ReactNode }) {
  const t = await getTranslations("org.nav");
  return (
    <>
      <h1 className="mb-4 text-2xl font-semibold tracking-tight">{t("title")}</h1>
      <SubNav
        label={t("title")}
        items={[
          { href: "/organizacion", label: t("today"), exact: true },
          { href: "/organizacion/tareas", label: t("tasks") },
          { href: "/organizacion/semana", label: t("week") },
          { href: "/organizacion/revision", label: t("review") },
        ]}
      />
      {children}
    </>
  );
}
