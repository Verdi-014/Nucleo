import { getTranslations } from "next-intl/server";
import { Trash2 } from "lucide-react";
import { deleteAssessment } from "../actions";
import type { Assessment } from "../queries";
import { GradeInput } from "./assessment-form";

export async function AssessmentRow({ a, subject, today }: { a: Assessment; subject?: { name: string; color: string }; today: string }) {
  const t = await getTranslations("study.assessment");
  const days = Math.round((Date.parse(a.due_on) - Date.parse(today)) / 86_400_000);
  const date = new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${a.due_on}T12:00:00Z`));
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-2 font-medium">
          {subject && <span className="size-2.5 shrink-0 rounded-full" style={{ background: subject.color }} aria-hidden />}
          <span className="truncate">{subject ? `${subject.name} · ` : ""}{a.title}</span>
          {a.is_final && <span className="rounded border border-border px-1.5 text-[11px] text-muted">{t("final")}</span>}
        </p>
        <p className="text-xs text-muted">
          {t(`kinds.${a.kind}`)} · {date}
          {a.grade == null && days >= 0 && <> · {days === 0 ? t("today") : t("inDays", { days })}</>}
          {" · "}{t("weightShort", { weight: a.weight })}
        </p>
      </div>
      <GradeInput assessment={a} />
      <form action={deleteAssessment}>
        <input type="hidden" name="id" value={a.id} />
        <button type="submit" className="rounded-md p-2 text-muted hover:bg-surface-2 hover:text-danger" aria-label={t("delete", { title: a.title })}>
          <Trash2 className="size-4" strokeWidth={1.75} aria-hidden />
        </button>
      </form>
    </li>
  );
}
