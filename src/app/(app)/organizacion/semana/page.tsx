import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { ChevronLeft, ChevronRight, TriangleAlert, BookOpen, GraduationCap } from "lucide-react";
import { Alert, Card } from "@/components/ui/card";
import { buttonClass } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { requireReadyUser } from "@/lib/auth/session";
import { userToday } from "@/lib/today";
import { addDays, weekStart } from "@/lib/domain/dates";
import { getWeek } from "@/features/organizacion/queries";
import { TaskCheck } from "@/components/task-check";
import { LoadBar, hm } from "@/features/organizacion/ui/load-bar";

export const metadata = { title: "Semana" };

const fmt = (iso: string, opts: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("es-ES", { ...opts, timeZone: "UTC" }).format(new Date(`${iso}T12:00:00Z`));

export default async function WeekPage({ searchParams }: PageProps<"/organizacion/semana">) {
  const { profile } = await requireReadyUser();
  const sp = await searchParams;
  const today = userToday(profile);
  const base = typeof sp.semana === "string" && /^\d{4}-\d{2}-\d{2}$/.test(sp.semana) ? sp.semana : today;
  const ws = weekStart(base);
  const t = await getTranslations("org.week");
  const { days, load } = await getWeek(ws, profile.free_minutes);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1">
          <Link href={`/organizacion/semana?semana=${addDays(ws, -7)}`} className={buttonClass("ghost", "sm")} aria-label={t("prev")}><ChevronLeft className="size-4" aria-hidden /></Link>
          <h2 className="min-w-44 text-center font-medium">{t("range", { from: fmt(ws, { day: "numeric", month: "short" }), to: fmt(addDays(ws, 6), { day: "numeric", month: "short" }) })}</h2>
          <Link href={`/organizacion/semana?semana=${addDays(ws, 7)}`} className={buttonClass("ghost", "sm")} aria-label={t("next")}><ChevronRight className="size-4" aria-hidden /></Link>
        </div>
        {ws !== weekStart(today) && <Link href="/organizacion/semana" className="text-sm text-accent hover:underline">{t("thisWeek")}</Link>}
      </div>

      <Card>
        <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2 text-sm">
          <span className="font-medium">{t("load")}</span>
          <span className="text-muted">{t("loadValue", { planned: hm(load.plannedMin), free: hm(load.freeMin) })}</span>
        </div>
        <LoadBar planned={load.plannedMin} free={load.freeMin} label={t("load")} />
        {load.overloaded && (
          <Alert tone="warning" className="mt-3 flex items-start gap-2">
            <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
            <span>{t("overloaded", { extra: hm(load.plannedMin - load.freeMin) })}</span>
          </Alert>
        )}
      </Card>

      <ol className="flex flex-col gap-2">
        {days.map((d) => {
          const isToday = d.date === today;
          return (
            <li key={d.date} className={cn("grid gap-3 rounded-[var(--radius-card)] border bg-surface p-4 sm:grid-cols-[10rem_1fr] sm:gap-5", isToday ? "border-accent" : "border-border")}>
              <div className="flex flex-col gap-1.5">
                <h3 className="flex items-baseline justify-between gap-2 text-sm">
                  <span className={cn("font-medium first-letter:uppercase", isToday && "text-accent")}>{fmt(d.date, { weekday: "long" })}</span>
                  <span className="text-xs text-muted">{fmt(d.date, { day: "numeric", month: "short" })}</span>
                </h3>
                <LoadBar planned={d.planned} free={d.free} label={t("dayLoad", { day: fmt(d.date, { weekday: "long" }) })} />
                <p className={cn("text-xs", d.planned > d.free ? "text-danger" : "text-muted")}>{t("dayValue", { planned: d.planned, free: d.free })}</p>
              </div>
              <ul className="flex flex-col gap-1.5 text-sm">
                {d.classes.map((c, i) => (
                  <li key={`c${i}`} className="flex items-start gap-1.5 text-xs text-muted">
                    <GraduationCap className="mt-0.5 size-3.5 shrink-0" style={{ color: c.color }} aria-hidden />
                    <span>{c.start}–{c.end} {c.name}{c.room ? ` · ${c.room}` : ""}</span>
                  </li>
                ))}
                {d.blocks.map((b) => (
                  <li key={b.id} className={cn("flex items-start gap-1.5 text-xs", b.done && "text-muted line-through")}>
                    <BookOpen className="mt-0.5 size-3.5 shrink-0 text-accent" aria-hidden />
                    <span>{t("block", { minutes: b.minutes, topic: b.topic ?? "" })}</span>
                  </li>
                ))}
                {d.tasks.map((x) => (
                  <li key={x.id} className="flex items-start gap-2">
                    <TaskCheck id={x.id} title={x.title} done={x.status === "done"} className="mt-0.5 size-4" />
                    <span className={cn("leading-snug", x.status === "done" && "text-muted line-through")}>{x.title}</span>
                  </li>
                ))}
                {!d.classes.length && !d.blocks.length && !d.tasks.length && <li className="text-xs text-muted">{t("empty")}</li>}
              </ul>
            </li>
          );
        })}
      </ol>
      <p className="text-xs text-muted">{t("freeHint")} <Link href="/perfil" className="text-accent underline">{t("editFree")}</Link></p>
    </div>
  );
}
