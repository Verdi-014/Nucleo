import { getTranslations } from "next-intl/server";
import { Card, CardTitle } from "@/components/ui/card";
import { WeekColumns } from "@/components/charts/bars";
import { requireReadyUser } from "@/lib/auth/session";
import { lastNDays, weekdayIndex } from "@/lib/domain/dates";
import { getHabits, getRecentWellness } from "@/features/bienestar/queries";
import { HealthForm, WaterCounter } from "@/features/bienestar/ui/health-form";
import { Habits } from "@/features/bienestar/ui/habits";

export const metadata = { title: "Salud física" };

export default async function PhysicalPage() {
  const { profile } = await requireReadyUser();
  const t = await getTranslations("wellness.physical");
  const tw = await getTranslations("weekdays");
  const short = tw.raw("short") as string[];
  const long = tw.raw("long") as string[];
  const w = await getRecentWellness(profile.timezone, 7);
  const habits = await getHabits(w.today);
  const log = w.health.get(w.today) ?? null;
  const days = lastNDays(w.today, 7);
  const col = (f: (d: string) => number | null) => days.map((d) => ({ label: short[weekdayIndex(d)], long: long[weekdayIndex(d)], value: f(d) }));

  return (
    <div className="flex flex-col gap-5">
      <div className="grid gap-5 md:grid-cols-2">
        <Card>
          <CardTitle>{t("water")}</CardTitle>
          <WaterCounter glasses={log?.water_glasses ?? 0} />
        </Card>
        <Card>
          <CardTitle>{t("today")}</CardTitle>
          <HealthForm log={log} />
        </Card>
      </div>
      <Card>
        <CardTitle>{t("habits")}</CardTitle>
        <Habits habits={habits} />
      </Card>
      <Card>
        <CardTitle>{t("week")}</CardTitle>
        <div className="grid gap-6 md:grid-cols-3">
          <section><h3 className="mb-2 text-sm text-muted">{t("sleepChart")}</h3>
            <WeekColumns label={t("sleepChart")} format={(v) => `${v}h`} goal={profile.weekly_goals.sleepHours} days={col((d) => w.health.get(d)?.sleep_hours ?? null)} /></section>
          <section><h3 className="mb-2 text-sm text-muted">{t("waterChart")}</h3>
            <WeekColumns label={t("waterChart")} format={(v) => String(v)} goal={8} color="var(--color-organizacion)" days={col((d) => w.health.get(d)?.water_glasses ?? null)} /></section>
          <section><h3 className="mb-2 text-sm text-muted">{t("movementChart")}</h3>
            <WeekColumns label={t("movementChart")} format={(v) => `${v}′`} goal={30} color="var(--color-bienestar)" days={col((d) => w.health.get(d)?.movement_min ?? null)} /></section>
        </div>
      </Card>
    </div>
  );
}
