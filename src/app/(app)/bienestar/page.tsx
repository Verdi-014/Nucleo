import { getTranslations } from "next-intl/server";
import { Card, PageHeader } from "@/components/ui/card";

export async function generateMetadata() {
  const t = await getTranslations("nav");
  return { title: t("bienestar") };
}

export default async function Page() {
  const t = await getTranslations();
  return (
    <>
      <PageHeader title={t("nav.bienestar")} />
      <Card>
        <p className="text-sm text-muted">{t("app.comingSoon", { phase: 5 })}</p>
      </Card>
    </>
  );
}
