import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { CheckCircle2, Clock, HeartPulse, ListTodo, TriangleAlert } from "lucide-react";
import { Alert, Card, CardTitle } from "@/components/ui/card";
import { requireReadyUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { userToday } from "@/lib/today";
import { addDays, todayISO, weekDates, weekStart } from "@/lib/domain/dates";
import { getWeek } from "@/features/organizacion/queries";
import { ReviewForm } from "@/features/organizacion/ui/review-form";
import { hm } from "@/features/organizacion/ui/load-bar";

export const metadata = { title: "Revisión semanal" };

/**
 * Revisión de 2 minutos: resumen de la semana en curso (se suele hacer el domingo),
 * carga de la que viene y tres preguntas breves.
 */
export default async function ReviewPage() {
  const { profile } = await requireReadyUser();
  const t = await getTranslations("org.review");
  const tz = profile.timezone || "Europe/Madrid";
  const today = userToday(profile);
  const ws = weekStart(today);
  const nextWs = addDays(ws, 7);
  const week = new Set(weekDates(today));
  const since = new Date(Date.parse(`${ws}T00:00:00Z`) - 86_400_000).toISOString();
  const supabase = await createClient();
  const [done, pending, poms, checkins, next, { data: saved }, { data: past }] = await Promise.all([
    supabase.from("tasks").select("completed_at").eq("status", "done").gte("completed_at", since),
    supabase.from("tasks").select("id", { count: "exact", head: true }).neq("status", "done").is("parent_id", null).lt("due_on", nextWs),
    supabase.from("pomodoro_sessions").select("started_at, duration_min").gte("started_at", since),
    supabase.from("checkins").select("date, mood, stress").gte("date", ws).lte("date", today),
    getWeek(nextWs, profile.free_minutes),
    supabase.from("weekly_reviews").select("answers").eq("week_start", ws).maybeSingle(),
    supabase.from("weekly_reviews").select("week_start, answers, overloaded").lt("week_start", ws).order("week_start", { ascending: false }).limit(4),
  ]);
  const local = (ts: string) => todayISO(tz, new Date(ts));
  const doneCount = (done.data ?? []).filter((x) => x.completed_at && week.has(local(x.completed_at))).length;
  const studyMin = (poms.data ?? []).filter((p) => week.has(local(p.started_at))).reduce((s, p) => s + p.duration_min, 0);
  const moods = (checkins.data ?? []).map((c) => c.mood).filter((m): m is number => m != null);
  const avgMood = moods.length ? (moods.reduce((a, b) => a + b, 0) / moods.length).toLocaleString("es-ES", { maximumFractionDigits: 1 }) : "—";
  const answers = (saved?.answers ?? {}) as Record<string, string>;

  const stats = [
    { icon: CheckCircle2, label: t("done"), value: String(doneCount) },
    { icon: ListTodo, label: t("pending"), value: String(pending.count ?? 0) },
    { icon: Clock, label: t("studied"), value: hm(studyMin) },
    { icon: HeartPulse, label: t("mood"), value: moods.length ? `${avgMood} / 5` : "—" },
  ];

  return (
    <div className="flex flex-col gap-5">
      <p className="text-sm text-muted">{t("intro")}</p>
      <Card>
        <CardTitle>{t("thisWeek")}</CardTitle>
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {stats.map(({ icon: Icon, label, value }) => (
            <div key={label} className="rounded-lg bg-surface-2 p-3">
              <dt className="flex items-center gap-1.5 text-xs text-muted"><Icon className="size-3.5" aria-hidden />{label}</dt>
              <dd className="mt-1 text-lg font-semibold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
      </Card>
      <Card>
        <CardTitle action={<Link href={`/organizacion/semana?semana=${nextWs}`} className="text-sm text-accent hover:underline">{t("openNext")}</Link>}>{t("nextWeek")}</CardTitle>
        <p className="text-sm">{t("nextLoad", { planned: hm(next.load.plannedMin), free: hm(next.load.freeMin) })}</p>
        {next.load.overloaded ? (
          <Alert tone="warning" className="mt-3 flex items-start gap-2">
            <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
            <span>{t("overloaded")}</span>
          </Alert>
        ) : <p className="mt-2 text-sm text-success">{t("balanced")}</p>}
      </Card>
      <Card>
        <CardTitle>{t("questions")}</CardTitle>
        <ReviewForm weekStart={ws} answers={answers} planned={next.load.plannedMin} free={next.load.freeMin} overloaded={next.load.overloaded} />
      </Card>
      {past && past.length > 0 && (
        <Card>
          <CardTitle>{t("past")}</CardTitle>
          <ul className="flex flex-col gap-3 text-sm">
            {past.map((r) => {
              const a = r.answers as Record<string, string>;
              return (
                <li key={r.week_start}>
                  <p className="text-xs text-muted">{t("weekOf", { date: r.week_start.slice(8, 10) + "/" + r.week_start.slice(5, 7) })}</p>
                  {a.focus && <p>{t("focusWas", { focus: a.focus })}</p>}
                </li>
              );
            })}
          </ul>
        </Card>
      )}
    </div>
  );
}
