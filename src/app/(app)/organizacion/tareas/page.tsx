import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Card, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/cn";
import { requireReadyUser } from "@/lib/auth/session";
import { userToday } from "@/lib/today";
import { addDays } from "@/lib/domain/dates";
import { getSubjects } from "@/features/estudios/queries";
import { getTasks, type TaskFilter, type TaskWithSubs } from "@/features/organizacion/queries";
import { TaskItem } from "@/features/organizacion/ui/task-item";
import { TaskForm } from "@/features/organizacion/ui/task-form";

export const metadata = { title: "Tareas" };
const FILTERS: TaskFilter[] = ["pendientes", "bandeja", "hechas"];

export default async function TasksPage({ searchParams }: PageProps<"/organizacion/tareas">) {
  const { profile } = await requireReadyUser();
  const sp = await searchParams;
  const filter: TaskFilter = FILTERS.includes(sp.filtro as TaskFilter) ? (sp.filtro as TaskFilter) : "pendientes";
  const subjectId = typeof sp.asignatura === "string" && /^[0-9a-f-]{36}$/.test(sp.asignatura) ? sp.asignatura : undefined;
  const t = await getTranslations("org.tasks");
  const today = userToday(profile);
  const [tasks, subjects] = await Promise.all([getTasks(filter, today, subjectId), getSubjects()]);

  const groups: { key: string; items: TaskWithSubs[] }[] =
    filter === "pendientes"
      ? [
          { key: "overdue", items: tasks.filter((x) => x.due_on && x.due_on < today) },
          { key: "today", items: tasks.filter((x) => x.due_on === today) },
          { key: "next7", items: tasks.filter((x) => x.due_on && x.due_on > today && x.due_on <= addDays(today, 7)) },
          { key: "later", items: tasks.filter((x) => x.due_on && x.due_on > addDays(today, 7)) },
          { key: "noDate", items: tasks.filter((x) => !x.due_on) },
        ]
      : [{ key: filter, items: tasks }];
  const href = (f: TaskFilter) => `/organizacion/tareas?filtro=${f}${subjectId ? `&asignatura=${subjectId}` : ""}`;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav aria-label={t("filters")} className="flex gap-1 rounded-lg bg-surface-2 p-1">
          {FILTERS.map((f) => (
            <Link key={f} href={href(f)} aria-current={f === filter ? "page" : undefined}
              className={cn("rounded-md px-3 py-1.5 text-sm", f === filter ? "bg-surface font-medium shadow-sm" : "text-muted hover:text-fg")}>
              {t(`filter.${f}`)}
            </Link>
          ))}
        </nav>
        {subjects.length > 0 && (
          <div className="flex flex-wrap gap-1.5 text-xs" aria-label={t("bySubject")}>
            <Link href={`/organizacion/tareas?filtro=${filter}`} className={cn("rounded-full border px-2.5 py-1", !subjectId ? "border-accent text-accent" : "border-border text-muted")}>{t("allSubjects")}</Link>
            {subjects.map((s) => (
              <Link key={s.id} href={`/organizacion/tareas?filtro=${filter}&asignatura=${s.id}`}
                className={cn("flex items-center gap-1.5 rounded-full border px-2.5 py-1", subjectId === s.id ? "border-accent text-accent" : "border-border text-muted")}>
                <span className="size-2 rounded-full" style={{ background: s.color }} aria-hidden />{s.name}
              </Link>
            ))}
          </div>
        )}
      </div>

      {filter === "bandeja" && <p className="text-sm text-muted">{t("inboxHint")}</p>}

      {groups.filter((g) => g.items.length).map((g) => (
        <Card key={g.key}>
          <CardTitle>{t(`group.${g.key}`)} <span className="ml-1 font-normal text-muted">{g.items.length}</span></CardTitle>
          <ul className="-my-3 divide-y divide-border">
            {g.items.map((x) => <TaskItem key={x.id} task={x} today={today} subjects={subjects} triage={filter === "bandeja"} />)}
          </ul>
        </Card>
      ))}
      {!tasks.length && <p className="text-sm text-muted">{t(`empty.${filter}`)}</p>}

      {filter !== "hechas" && (
        <Card>
          <CardTitle>{t("new")}</CardTitle>
          <TaskForm subjects={subjects} />
        </Card>
      )}
    </div>
  );
}
