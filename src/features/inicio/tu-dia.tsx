import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { BatteryLow, CalendarClock, Coffee, Flame, ListChecks, Waves, ClipboardList } from "lucide-react";
import { Card } from "@/components/ui/card";
import { TaskCheck } from "@/components/task-check";
import type { getHomeData } from "./queries";
import { QuickCheckin } from "./quick-checkin";
import type { RuleMessage } from "@/lib/domain/today-rules";

type HomeData = Awaited<ReturnType<typeof getHomeData>>;

const RULE_ICONS: Record<RuleMessage["key"], typeof BatteryLow> = {
  lowEnergy: BatteryLow,
  highLoad: Waves,
  examSoon: CalendarClock,
  breaks: Coffee,
  sundayReview: ClipboardList,
  sundayOverload: ClipboardList,
};
const RULE_LINKS: Partial<Record<RuleMessage["key"], string>> = {
  highLoad: "/bienestar/respiracion",
  breaks: "/bienestar/pausas",
  sundayReview: "/organizacion/revision",
  sundayOverload: "/organizacion/revision",
  examSoon: "/estudios/pomodoro",
};

export async function TuDia({ data }: { data: HomeData }) {
  const t = await getTranslations("today");
  const { plan, nextExam, streak, today } = data;
  const daysToExam = nextExam ? Math.round((Date.parse(nextExam.due_on) - Date.parse(today)) / 86_400_000) : null;
  const dateLabel = new Intl.DateTimeFormat("es-ES", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(`${today}T12:00:00Z`));

  return (
    <Card className="flex flex-col gap-6" aria-labelledby="tudia-title">
      <header className="flex items-baseline justify-between gap-3">
        <h2 id="tudia-title" className="text-lg font-semibold">{t("title")}</h2>
        <p className="text-sm text-muted first-letter:uppercase">{dateLabel}</p>
      </header>

      {plan.messages.length > 0 && (
        <ul className="flex flex-col gap-2" aria-label={t("adaptations")}>
          {plan.messages.map((m) => {
            const Icon = RULE_ICONS[m.key];
            const href = RULE_LINKS[m.key];
            return (
              <li key={m.key} className="flex items-start gap-3 rounded-lg bg-surface-2 px-3 py-2.5 text-sm">
                <Icon className="mt-0.5 size-4 shrink-0 text-accent" strokeWidth={1.75} aria-hidden />
                <span className="flex-1">
                  {t(`rules.${m.key}`, m.params as Record<string, string | number>)}
                  {href && (
                    <>
                      {" "}
                      <Link href={href} className="text-accent underline">{t(`rulesCta.${m.key}`)}</Link>
                    </>
                  )}
                </span>
              </li>
            );
          })}
        </ul>
      )}

      <section aria-labelledby="prio-title">
        <h3 id="prio-title" className="mb-2 flex items-center gap-2 text-sm font-medium">
          <ListChecks className="size-4 text-muted" strokeWidth={1.75} aria-hidden />
          {t("priorities", { count: plan.priorities.length })}
        </h3>
        {plan.priorities.length === 0 ? (
          <p className="text-sm text-muted">
            {t("noPriorities")} <Link href="/organizacion/tareas" className="text-accent underline">{t("addTask")}</Link>
          </p>
        ) : (
          <ul className="flex flex-col divide-y divide-border">
            {plan.priorities.map((task) => (
              <li key={task.id} className="flex items-center gap-3 py-2.5">
                <TaskCheck id={task.id} title={task.title} done={false} />
                <span className="flex-1 text-[15px]">{task.title}</span>
                {task.urgent && <span className="rounded-full bg-warning-soft px-2 py-0.5 text-[11px] font-medium text-warning">{t("urgent")}</span>}
              </li>
            ))}
          </ul>
        )}
        <p className="mt-2 text-xs text-muted">
          {t("capacity", { minutes: plan.capacityMin, study: plan.suggestedStudyMin })}
        </p>
      </section>

      <section aria-labelledby="checkin-title" className="border-t border-border pt-5">
        <h3 id="checkin-title" className="mb-3 text-sm font-medium">{t("checkinTitle")}</h3>
        <QuickCheckin checkin={data.checkin} />
      </section>

      <div className="grid grid-cols-2 gap-3 border-t border-border pt-5">
        <div className="rounded-lg border border-border p-3">
          <p className="flex items-center gap-1.5 text-xs text-muted">
            <CalendarClock className="size-3.5" strokeWidth={1.75} aria-hidden /> {t("nextExam")}
          </p>
          {nextExam && daysToExam != null ? (
            <>
              <p className="mt-1 text-2xl font-semibold tabular-nums">
                {daysToExam === 0 ? t("examToday") : t("examIn", { days: daysToExam })}
              </p>
              <p className="truncate text-sm" title={nextExam.title}>
                <span className="mr-1.5 inline-block size-2 rounded-full align-middle" style={{ background: nextExam.color }} aria-hidden />
                {nextExam.subjectName} · {nextExam.title}
              </p>
            </>
          ) : (
            <p className="mt-1 text-sm text-muted">{t("noExams")}</p>
          )}
        </div>
        <div className="rounded-lg border border-border p-3">
          <p className="flex items-center gap-1.5 text-xs text-muted">
            <Flame className="size-3.5" strokeWidth={1.75} aria-hidden /> {t("streak")}
          </p>
          <p className="mt-1 text-2xl font-semibold tabular-nums">{t("streakDays", { days: streak })}</p>
          <p className="text-xs text-muted">{t("streakHint")}</p>
        </div>
      </div>
    </Card>
  );
}
