import { getTranslations } from "next-intl/server";
import { SubNav } from "@/components/nav/sub-nav";

export default async function StudyLayout({ children }: { children: React.ReactNode }) {
  const t = await getTranslations("study.nav");
  return (
    <>
      <h1 className="mb-4 text-2xl font-semibold tracking-tight">{t("title")}</h1>
      <SubNav
        label={t("title")}
        items={[
          { href: "/estudios", label: t("subjects"), exact: true },
          { href: "/estudios/evaluaciones", label: t("assessments") },
          { href: "/estudios/pomodoro", label: t("pomodoro") },
          { href: "/estudios/flashcards", label: t("flashcards") },
          { href: "/estudios/plan-examen", label: t("examPlan") },
          { href: "/estudios/notas", label: t("notes") },
        ]}
      />
      {children}
    </>
  );
}
