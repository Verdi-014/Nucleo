import { getTranslations } from "next-intl/server";
import { Card } from "@/components/ui/card";
import { requireReadyUser } from "@/lib/auth/session";
import { Breathing } from "@/features/bienestar/ui/breathing";

export const metadata = { title: "Respiración" };

export default async function BreathingPage() {
  await requireReadyUser();
  const t = await getTranslations("wellness.breathing");
  return (
    <Card>
      <p className="mb-2 text-sm text-muted">{t("intro")}</p>
      <Breathing />
    </Card>
  );
}
