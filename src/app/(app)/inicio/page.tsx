import { getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/ui/card";
import { AreaScene } from "@/components/home/area-scene";
import { requireReadyUser } from "@/lib/auth/session";
import { getHomeData } from "@/features/inicio/queries";
import { TuDia } from "@/features/inicio/tu-dia";

export const metadata = { title: "Inicio" };

export default async function HomePage() {
  const { profile } = await requireReadyUser();
  const [t, data] = await Promise.all([getTranslations(), getHomeData(profile)]);
  return (
    <>
      <PageHeader
        title={profile.display_name ? t("home.greeting", { name: profile.display_name }) : t("home.greetingAnon")}
        subtitle={t("app.tagline")}
      />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:items-start">
        <AreaScene progress={data.progress} reducedMotion={profile.reduced_motion} />
        <TuDia data={data} />
      </div>
    </>
  );
}
