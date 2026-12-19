import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Lock } from "lucide-react";
import { Card, CardTitle, PageHeader } from "@/components/ui/card";
import { HBars, WeekColumns } from "@/components/charts/bars";
import { requireReadyUser } from "@/lib/auth/session";
import { isPro } from "@/lib/auth/plan";
import { createClient } from "@/lib/supabase/server";
import { userToday } from "@/lib/today";
import { addDays, todayISO } from "@/lib/domain/dates";
import { computeStreak } from "@/lib/domain/streaks";
import { average, bestStudyWeekday, moodBySleep, weeklySums } from "@/lib/domain/stats";

export const metadata = { title: "Estadísticas" };

const fmtWeek = (iso: string) => new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${iso}T12:00:00Z`));
const h1 = (m: number) => `${(m / 60).toLocaleString("es-ES", { maximumFractionDigits: 1 })} h`;

export default async function StatsPage() {
  const { profile } = await requireReadyUser();
  const t = await getTranslations("stats");
  const tw = await getTranslations("weekdays");
  const tz = profile.timezone || "Europe/Madrid";
  const today = userToday(profile);
  const from = addDays(today, -56);
  const since = new Date(Date.parse(`${from}T00:00:00Z`)).toISOString();
  const supabase = await createClient();
  const [pro, poms, tasks, checkins, health, activity, subjects] = await Promise.all([
    isPro(),
    supabase.from("pomodoro_sessions").select("started_at, duration_min, subject_id").gte("started_at", since),
    supabase.from("tasks").select("completed_at").eq("status", "done").gte("completed_at", since),
    supabase.from("checkins").select("date, mood, stress").gte("date", from),
    supabase.from("health_logs").select("date, sleep_hours").gte("date", from),
    supabase.from("activity_days").select("date").gte("date", addDays(today, -400)),
    supabase.from("subjects").select("id, name, color"),
  ]);
  const study = (poms.data ?? []).map((p) => ({ date: todayISO(tz, new Date(p.started_at)), minutes: p.duration_min, subject_id: p.subject_id }));
  const studyWeeks = weeklySums(study.map((s) => ({ date: s.date, value: s.minutes })), today, 4);
  const taskWeeks = weeklySums((tasks.data ?? []).filter((x) => x.completed_at).map((x) => ({ date: todayISO(tz, new Date(x.completed_at!)), value: 1 })), today, 4);
  const last28 = addDays(today, -27);
  const sleep = (health.data ?? []).map((x) => ({ date: x.date, sleep_hours: x.sleep_hours != null ? Number(x.sleep_hours) : null }));
  const activeDates = (activity.data ?? []).map((a) => a.date as string);

  const basic = [
    { label: t("streak"), value: t("days", { days: computeStreak(activeDates, today) }) },
    { label: t("activeDays"), value: String(activeDates.filter((d) => d >= last28).length) },
    { label: t("avgSleep"), value: average(sleep.filter((s) => s.date >= last28).map((s) => s.sleep_hours))?.toLocaleString("es-ES") ?? "—" },
    { label: t("avgMood"), value: average((checkins.data ?? []).filter((c) => c.date >= last28).map((c) => c.mood))?.toLocaleString("es-ES") ?? "—" },
  ];
  const weekCols = (rows: { weekStart: string; value: number }[]) => rows.map((r) => ({ label: fmtWeek(r.weekStart), long: t("weekOf", { date: fmtWeek(r.weekStart) }), value: r.value }));

  return (
    <>
      <PageHeader title={t("title")} subtitle={t("subtitle")} action={<Link href="/perfil" className="text-sm text-accent hover:underline">{t("back")}</Link>} />
      <div className="flex flex-col gap-5">
        <Card>
          <CardTitle>{t("last28")}</CardTitle>
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {basic.map((b) => (
              <div key={b.label} className="rounded-lg bg-surface-2 p-3">
                <dt className="text-xs text-muted">{b.label}</dt>
                <dd className="mt-1 text-lg font-semibold tabular-nums">{b.value}</dd>
              </div>
            ))}
          </dl>
        </Card>
        <div className="grid gap-5 md:grid-cols-2">
          <Card><CardTitle>{t("studyWeeks")}</CardTitle><WeekColumns label={t("studyWeeks")} format={h1} days={weekCols(studyWeeks)} goal={profile.weekly_goals.studyHours * 60} /></Card>
          <Card><CardTitle>{t("tasksWeeks")}</CardTitle><WeekColumns label={t("tasksWeeks")} format={String} color="var(--color-organizacion)" days={weekCols(taskWeeks)} /></Card>
        </div>

        <Card>
          <CardTitle>{t("advanced")}</CardTitle>
          {pro ? (
            <AdvancedStats study={study} subjects={subjects.data ?? []} checkins={checkins.data ?? []} sleep={sleep} weekday={(i) => (tw.raw("long") as string[])[i]} />
          ) : (
            <div className="flex flex-col items-start gap-2 text-sm">
              <p className="flex items-center gap-2 text-muted"><Lock className="size-4" aria-hidden />{t("proOnly")}</p>
              <Link href="/perfil/suscripcion" className="text-accent underline">{t("seePro")}</Link>
            </div>
          )}
        </Card>
      </div>
    </>
  );
}

async function AdvancedStats({ study, subjects, checkins, sleep, weekday }: {
  study: { date: string; minutes: number; subject_id: string | null }[];
  subjects: { id: string; name: string; color: string }[];
  checkins: { date: string; mood: number | null; stress: number | null }[];
  sleep: { date: string; sleep_hours: number | null }[];
  weekday: (i: number) => string;
}) {
  const t = await getTranslations("stats");
  const bySubject = subjects
    .map((s) => ({ label: s.name, color: s.color, value: study.filter((x) => x.subject_id === s.id).reduce((a, x) => a + x.minutes, 0) }))
    .filter((x) => x.value > 0)
    .sort((a, b) => b.value - a.value);
  const ms = moodBySleep(checkins, sleep);
  const best = bestStudyWeekday(study);
  const stress = checkins.map((c) => c.stress);
  const half = Math.floor(stress.length / 2);
  const before = average(stress.slice(0, half)), after = average(stress.slice(half));

  return (
    <div className="flex flex-col gap-6 text-sm">
      <section>
        <h3 className="mb-2 font-medium">{t("bySubject")}</h3>
        {bySubject.length ? <HBars items={bySubject} format={h1} label={t("bySubject")} /> : <p className="text-muted">{t("noData")}</p>}
      </section>
      <section>
        <h3 className="mb-1 font-medium">{t("sleepMood")}</h3>
        {ms.samples >= 4 && ms.enough != null && ms.little != null ? (
          <p>{t("sleepMoodValue", { enough: ms.enough.toLocaleString("es-ES"), little: ms.little.toLocaleString("es-ES") })}</p>
        ) : <p className="text-muted">{t("needMoreData")}</p>}
      </section>
      <section>
        <h3 className="mb-1 font-medium">{t("bestDay")}</h3>
        <p>{best != null ? t("bestDayValue", { day: weekday(best) }) : t("noData")}</p>
      </section>
      <section>
        <h3 className="mb-1 font-medium">{t("stressTrend")}</h3>
        <p>{before != null && after != null ? t(after < before - 0.3 ? "stressDown" : after > before + 0.3 ? "stressUp" : "stressFlat", { before: before.toLocaleString("es-ES"), after: after.toLocaleString("es-ES") }) : t("needMoreData")}</p>
      </section>
      <p className="text-xs text-muted">{t("caveat")}</p>
    </div>
  );
}
