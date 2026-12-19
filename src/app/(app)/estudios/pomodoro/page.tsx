import { getTranslations } from "next-intl/server";
import { Card, CardTitle } from "@/components/ui/card";
import { HBars, WeekColumns } from "@/components/charts/bars";
import { requireReadyUser } from "@/lib/auth/session";
import { getSubjects, getWeeklyStudyMinutes } from "@/features/estudios/queries";
import { PomodoroTimer } from "@/features/estudios/ui/pomodoro";
import { weekdayIndex } from "@/lib/domain/dates";

export const metadata = { title: "Pomodoro" };

const hours = (m: number) => `${(m / 60).toLocaleString("es-ES", { maximumFractionDigits: 1 })} h`;

export default async function PomodoroPage() {
  const { profile } = await requireReadyUser();
  const t = await getTranslations("study.pomodoro");
  const wd = await getTranslations("weekdays");
  const [subjects, weekly] = await Promise.all([getSubjects(), getWeeklyStudyMinutes(profile.timezone)]);
  const total = [...weekly.bySubject.values()].reduce((s, v) => s + v, 0);
  const goal = profile.weekly_goals.studyHours * 60;
  const items = [
    ...subjects.map((s) => ({ label: s.name, value: weekly.bySubject.get(s.id) ?? 0, color: s.color })),
    ...(weekly.bySubject.get(null) ? [{ label: t("noSubject"), value: weekly.bySubject.get(null) ?? 0, color: "var(--muted)" }] : []),
  ];
  const short = wd.raw("short") as string[];
  const long = wd.raw("long") as string[];

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <Card>
        <PomodoroTimer subjects={subjects} defaultWork={profile.pomodoro_work_min} defaultBreak={profile.pomodoro_break_min} />
      </Card>
      <div className="flex flex-col gap-5">
        <Card>
          <CardTitle>{t("weekBySubject")}</CardTitle>
          <p className="mb-3 text-sm text-muted">{t("weekTotal", { total: hours(total), goal: hours(goal) })}</p>
          {items.length ? <HBars items={items} format={hours} label={t("weekBySubject")} /> : <p className="text-sm text-muted">{t("noData")}</p>}
        </Card>
        <Card>
          <CardTitle>{t("weekByDay")}</CardTitle>
          <WeekColumns
            label={t("weekByDay")}
            format={(m) => `${Math.round(m)}′`}
            days={weekly.week.map((d) => ({ label: short[weekdayIndex(d)], long: long[weekdayIndex(d)], value: weekly.byDay.get(d) ?? 0 }))}
          />
        </Card>
      </div>
    </div>
  );
}
