import { getTranslations } from "next-intl/server";
import { Pin, PinOff, Repeat, Trash2, ChevronDown } from "lucide-react";
import { TaskCheck } from "@/components/task-check";
import { cn } from "@/lib/cn";
import { diffDays } from "@/lib/domain/dates";
import type { TaskWithSubs } from "../queries";
import { deleteTask, pinTask, triageTask } from "../task-actions";
import { SubtaskForm, TaskForm } from "./task-form";

type Subject = { id: string; name: string; color: string };

const fmtDay = (iso: string) =>
  new Intl.DateTimeFormat("es-ES", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${iso}T12:00:00Z`));

export async function DueLabel({ due, today }: { due: string; today: string }) {
  const t = await getTranslations("org.due");
  const d = diffDays(today, due);
  const label = d < 0 ? t("overdue", { days: -d }) : d === 0 ? t("today") : d === 1 ? t("tomorrow") : fmtDay(due);
  return <span className={cn(d < 0 && "font-medium text-danger", d === 0 && "text-accent")}>{label}</span>;
}

const iconBtn = "rounded p-1.5 text-muted hover:bg-surface-2 hover:text-fg";

/** Fila de tarea con subtareas, edición, fijar en Hoy y borrar. */
export async function TaskItem({ task, today, subjects, triage = false }: { task: TaskWithSubs; today: string; subjects: Subject[]; triage?: boolean }) {
  const t = await getTranslations("org.task");
  const subj = task.subject_id ? subjects.find((s) => s.id === task.subject_id) : null;
  const done = task.status === "done";
  const pinned = task.pinned_on === today;
  const subsDone = task.subtasks.filter((s) => s.status === "done").length;

  return (
    <li className="py-3">
      <div className="flex items-start gap-3">
        <TaskCheck id={task.id} title={task.title} done={done} className="mt-0.5" />
        <div className="min-w-0 flex-1">
          <p className={cn("text-[15px]", done && "text-muted line-through")}>
            {task.priority === 3 && !done && <span className="mr-1.5 font-semibold text-warning" aria-label={t("high")}>!</span>}
            {task.title}
          </p>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted">
            {task.due_on && <DueLabel due={task.due_on} today={today} />}
            {task.estimated_min ? <span>{t("minutes", { minutes: task.estimated_min })}</span> : null}
            {subj && <span className="flex items-center gap-1"><span className="size-2 rounded-full" style={{ background: subj.color }} aria-hidden />{subj.name}</span>}
            {task.recurrence && <span className="flex items-center gap-1"><Repeat className="size-3" aria-hidden />{t(`repeat.${task.recurrence.freq}`)}</span>}
            {task.subtasks.length > 0 && <span>{t("subtasks", { done: subsDone, total: task.subtasks.length })}</span>}
            {pinned && <span className="text-accent">{t("pinned")}</span>}
          </p>
        </div>
        {!done && !triage && (
          <form action={pinTask}>
            <input type="hidden" name="id" value={task.id} />
            <input type="hidden" name="pin" value={pinned ? "0" : "1"} />
            <button type="submit" className={iconBtn} aria-label={pinned ? t("unpin", { title: task.title }) : t("pin", { title: task.title })} title={pinned ? t("unpinShort") : t("pinShort")}>
              {pinned ? <PinOff className="size-4" strokeWidth={1.75} aria-hidden /> : <Pin className="size-4" strokeWidth={1.75} aria-hidden />}
            </button>
          </form>
        )}
        <form action={deleteTask}>
          <input type="hidden" name="id" value={task.id} />
          <button type="submit" className={cn(iconBtn, "hover:text-danger")} aria-label={t("delete", { title: task.title })}>
            <Trash2 className="size-4" strokeWidth={1.75} aria-hidden />
          </button>
        </form>
      </div>

      {triage && (
        <div className="mt-2 flex flex-wrap gap-1.5 pl-8" role="group" aria-label={t("triage", { title: task.title })}>
          {(["today", "tomorrow", "week", "none"] as const).map((w) => (
            <form key={w} action={triageTask}>
              <input type="hidden" name="id" value={task.id} />
              <input type="hidden" name="when" value={w} />
              <button type="submit" className="rounded-full border border-border-strong px-3 py-1 text-xs hover:border-accent hover:text-accent">{t(`when.${w}`)}</button>
            </form>
          ))}
        </div>
      )}

      {!done && !triage && (
        <details className="group mt-1 pl-8">
          <summary className="flex w-fit cursor-pointer list-none items-center gap-1 text-xs text-muted hover:text-fg">
            <ChevronDown className="size-3.5 transition-transform group-open:rotate-180" aria-hidden />
            {t("details")}
          </summary>
          <div className="mt-3 flex flex-col gap-4">
            {task.subtasks.length > 0 && (
              <ul className="flex flex-col gap-1.5" aria-label={t("subtasksLabel")}>
                {task.subtasks.map((s) => (
                  <li key={s.id} className="flex items-center gap-2.5 text-sm">
                    <TaskCheck id={s.id} title={s.title} done={s.status === "done"} className="size-4" />
                    <span className={cn("flex-1", s.status === "done" && "text-muted line-through")}>{s.title}</span>
                    <form action={deleteTask}>
                      <input type="hidden" name="id" value={s.id} />
                      <button type="submit" className={cn(iconBtn, "p-1 hover:text-danger")} aria-label={t("delete", { title: s.title })}>
                        <Trash2 className="size-3.5" strokeWidth={1.75} aria-hidden />
                      </button>
                    </form>
                  </li>
                ))}
              </ul>
            )}
            <SubtaskForm parentId={task.id} />
            <div className="rounded-lg border border-border p-3">
              <TaskForm subjects={subjects} task={task} />
            </div>
          </div>
        </details>
      )}
    </li>
  );
}
