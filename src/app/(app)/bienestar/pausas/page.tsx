import { getTranslations } from "next-intl/server";
import { Card, CardTitle } from "@/components/ui/card";
import { requireReadyUser } from "@/lib/auth/session";
import { weekDates } from "@/lib/domain/dates";
import { getRecentWellness } from "@/features/bienestar/queries";
import { ActiveBreak } from "@/features/bienestar/ui/active-break";

export const metadata = { title: "Pausas activas" };

export default async function BreaksPage() {
  const { profile } = await requireReadyUser();
  const t = await getTranslations("wellness.breaks");
  const w = await getRecentWellness(profile.timezone, 7);
  const week = new Set(weekDates(w.today));
  const count = w.sessions.filter((s) => s.kind === "active_break" && week.has(s.date)).length;
  return (
    <div className="flex flex-col gap-5">
      <Card>
        <CardTitle>{t("title")}</CardTitle>
        <p className="mb-4 text-sm text-muted">{t("intro")}</p>
        <ActiveBreak />
      </Card>
      <p className="text-sm text-muted" role="status">{t("weekCount", { count, goal: profile.weekly_goals.activeBreaks })}</p>
    </div>
  );
}
