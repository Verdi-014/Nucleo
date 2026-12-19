import { getTranslations } from "next-intl/server";
import { Card, PageHeader } from "@/components/ui/card";
import { requireReadyUser } from "@/lib/auth/session";

export const metadata = { title: "Inicio" };

export default async function HomePage() {
  const { profile } = await requireReadyUser();
  const t = await getTranslations();
  return (
    <>
      <PageHeader
        title={profile.display_name ? t("home.greeting", { name: profile.display_name }) : t("home.greetingAnon")}
        subtitle={t("app.tagline")}
      />
      <Card>
        <p className="text-sm text-muted">{t("app.comingSoon", { phase: 2 })}</p>
      </Card>
    </>
  );
}
