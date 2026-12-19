import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { ChevronRight, Plus } from "lucide-react";
import { Card } from "@/components/ui/card";
import { requireReadyUser } from "@/lib/auth/session";
import { getAssessments, getSubjects, getWeeklyStudyMinutes } from "@/features/estudios/queries";
import { SubjectForm } from "@/features/estudios/ui/subject-form";
import { neededGrade } from "@/lib/domain/grades";
import { userToday } from "@/lib/today";

export const metadata = { title: "Estudios" };

export default async function SubjectsPage() {
  const { profile } = await requireReadyUser();
  const t = await getTranslations("study");
  const today = userToday(profile);
  const [subjects, assessments, weekly] = await Promise.all([getSubjects(), getAssessments(), getWeeklyStudyMinutes(profile.timezone)]);
  const dayNames = (await getTranslations("weekdays")).raw("short") as string[];

  return (
    <div className="flex flex-col gap-5">
      {subjects.length === 0 && <p className="text-sm text-muted">{t("subject.empty")}</p>}
      <ul className="grid gap-4 sm:grid-cols-2">
        {subjects.map((s) => {
          const items = assessments.filter((a) => a.subject_id === s.id);
          const next = items.find((a) => a.grade == null && a.due_on >= today);
          const calc = s.target_grade != null && items.length ? neededGrade(items.map((a) => ({ weight: a.weight, grade: a.grade, isFinal: a.is_final })), s.target_grade) : null;
          const minutes = weekly.bySubject.get(s.id) ?? 0;
          return (
            <li key={s.id}>
              <Link href={`/estudios/asignaturas/${s.id}`} className="group block rounded-[var(--radius-card)] border border-border bg-surface p-5 hover:border-border-strong">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="flex items-center gap-2 text-base font-semibold">
                      <span className="size-3 shrink-0 rounded-full" style={{ background: s.color }} aria-hidden />
                      <span className="truncate">{s.name}</span>
                    </p>
                    {s.teacher && <p className="text-sm text-muted">{s.teacher}</p>}
                  </div>
                  <ChevronRight className="size-5 text-muted group-hover:text-fg" strokeWidth={1.5} aria-hidden />
                </div>
                <dl className="mt-4 grid grid-cols-3 gap-2 text-sm">
                  <div>
                    <dt className="text-xs text-muted">{t("subject.thisWeek")}</dt>
                    <dd className="tabular-nums">{(minutes / 60).toLocaleString("es-ES", { maximumFractionDigits: 1 })} h</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted">{t("subject.target")}</dt>
                    <dd className="tabular-nums">{s.target_grade ?? "—"}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted">{t("subject.needed")}</dt>
                    <dd className="tabular-nums">
                      {calc?.status === "needed" ? calc.needed.toLocaleString("es-ES") : calc?.status === "achieved" ? "✓" : calc?.status === "impossible" ? ">10" : "—"}
                    </dd>
                  </div>
                </dl>
                <p className="mt-3 truncate text-xs text-muted">
                  {next ? t("subject.next", { title: next.title, date: next.due_on.slice(8, 10) + "/" + next.due_on.slice(5, 7) }) : t("subject.noNext")}
                  {s.schedule.length > 0 && <> · {s.schedule.map((sl) => `${dayNames[sl.weekday]} ${sl.start}`).join(", ")}</>}
                </p>
              </Link>
            </li>
          );
        })}
      </ul>
      <Card>
        <details open={subjects.length === 0}>
          <summary className="flex cursor-pointer list-none items-center gap-2 font-medium">
            <Plus className="size-4 text-accent" aria-hidden /> {t("subject.new")}
          </summary>
          <div className="mt-4">
            <SubjectForm />
          </div>
        </details>
      </Card>
    </div>
  );
}
