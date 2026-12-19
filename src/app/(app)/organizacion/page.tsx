import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Inbox, TriangleAlert } from "lucide-react";
import { Alert, Card, CardTitle } from "@/components/ui/card";
import { requireReadyUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { userToday } from "@/lib/today";
import { weekdayIndex } from "@/lib/domain/dates";
import { DEFAULT_TASK_MIN, getInboxCount, getTasks, getWeek } from "@/features/organizacion/queries";
import { TaskItem } from "@/features/organizacion/ui/task-item";
import { TaskForm } from "@/features/organizacion/ui/task-form";
import { LoadBar, hm } from "@/features/organizacion/ui/load-bar";
import { BlockCheck } from "@/features/estudios/ui/block-check";

export const metadata = { title: "Hoy" };

export default async function TodayPage() {
  const { profile } = await requireReadyUser();
  const t = await getTranslations("org.today");
  const today = userToday(profile);
  const supabase = await createClient();
  const [tasks, inbox, week, { data: blocks }] = await Promise.all([
    getTasks("pendientes", today),
    getInboxCount(),
    getWeek(today, profile.free_minutes),
    supabase.from("study_blocks").select("id, minutes, topic, done, subjects(name, color)").eq("date", today),
  ]);
  const subjects = week.subjects;
  const overdue = tasks.filter((x) => x.due_on && x.due_on < today && x.pinned_on !== today);
  const forToday = tasks.filter((x) => x.due_on === today || x.pinned_on === today);
  const free = profile.free_minutes[weekdayIndex(today)] ?? 0;
  const planned =
    [...overdue, ...forToday].reduce((s, x) => s + (x.estimated_min ?? DEFAULT_TASK_MIN), 0) +
    (blocks ?? []).filter((b) => !b.done).reduce((s, b) => s + b.minutes, 0);

  return (
    <div className="flex flex-col gap-5">
      <Card>
        <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2 text-sm">
          <span className="font-medium">{t("load")}</span>
          <span className="text-muted">{t("loadValue", { planned: hm(planned), free: hm(free) })}</span>
        </div>
        <LoadBar planned={planned} free={free} label={t("load")} />
        {planned > free && (
          <Alert tone="warning" className="mt-3 flex items-start gap-2">
            <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
            <span>{t("overToday", { extra: hm(planned - free) })}</span>
          </Alert>
        )}
        {week.load.overloaded && (
          <p className="mt-3 text-sm text-muted">
            {t("overWeek", { planned: hm(week.load.plannedMin), free: hm(week.load.freeMin) })}{" "}
            <Link href="/organizacion/semana" className="text-accent underline">{t("seeWeek")}</Link>
          </p>
        )}
      </Card>

      {inbox > 0 && (
        <Link href="/organizacion/tareas?filtro=bandeja" className="flex items-center gap-3 rounded-[var(--radius-card)] border border-border bg-surface px-5 py-3 text-sm hover:border-border-strong">
          <Inbox className="size-4 text-accent" strokeWidth={1.75} aria-hidden />
          <span className="flex-1">{t("inbox", { count: inbox })}</span>
          <span className="text-accent">{t("triage")}</span>
        </Link>
      )}

      {overdue.length > 0 && (
        <Card>
          <CardTitle>{t("overdue")}</CardTitle>
          <ul className="-my-3 divide-y divide-border">
            {overdue.map((x) => <TaskItem key={x.id} task={x} today={today} subjects={subjects} />)}
          </ul>
        </Card>
      )}

      <Card>
        <CardTitle>{t("todayTasks")}</CardTitle>
        {forToday.length ? (
          <ul className="-my-3 divide-y divide-border">
            {forToday.map((x) => <TaskItem key={x.id} task={x} today={today} subjects={subjects} />)}
          </ul>
        ) : <p className="text-sm text-muted">{t("noTasks")}</p>}
        <details className="mt-4 border-t border-border pt-4">
          <summary className="cursor-pointer text-sm font-medium text-accent">{t("addForToday")}</summary>
          <div className="mt-3"><TaskForm subjects={subjects} defaultDue={today} /></div>
        </details>
      </Card>

      <Card>
        <CardTitle action={<Link href="/estudios/plan-examen" className="text-sm text-accent hover:underline">{t("plan")}</Link>}>{t("study")}</CardTitle>
        {blocks?.length ? (
          <ul className="flex flex-col gap-2">
            {blocks.map((b) => {
              const s = (Array.isArray(b.subjects) ? b.subjects[0] : b.subjects) as { name: string; color: string } | null;
              const label = `${s?.name ?? ""} · ${b.minutes} min${b.topic ? ` — ${b.topic}` : ""}`;
              return (
                <li key={b.id} className="flex items-center gap-3 text-sm">
                  <BlockCheck id={b.id} done={b.done} label={label} />
                  <span className="size-2 rounded-full" style={{ background: s?.color }} aria-hidden />
                  <span className={b.done ? "text-muted line-through" : ""}>{label}</span>
                </li>
              );
            })}
          </ul>
        ) : <p className="text-sm text-muted">{t("noStudy")}</p>}
      </Card>
    </div>
  );
}
