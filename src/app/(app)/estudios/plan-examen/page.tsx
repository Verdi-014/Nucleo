import { getFormatter, getTranslations } from "next-intl/server";
import { Trash2 } from "lucide-react";
import { Card, CardTitle } from "@/components/ui/card";
import { requireReadyUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { getAssessments, getCommittedMinutes, getSubjects } from "@/features/estudios/queries";
import { ExamPlanner, type PlannerExam } from "@/features/estudios/ui/exam-planner";
import { BlockCheck } from "@/features/estudios/ui/block-check";
import { deleteStudyBlock } from "@/features/estudios/actions";
import { userToday } from "@/lib/today";
import { isPro } from "@/lib/auth/plan";
import { AiPlan } from "@/features/ia/ai-plan";

export const metadata = { title: "Plan de examen" };

export default async function ExamPlanPage() {
  const { profile } = await requireReadyUser();
  const t = await getTranslations("study.plan");
  const f = await getFormatter();
  const today = userToday(profile);
  const supabase = await createClient();
  const [assessments, subjects, committed, { data: blocks }] = await Promise.all([
    getAssessments(),
    getSubjects(),
    getCommittedMinutes(today, 120),
    supabase.from("study_blocks").select("id, assessment_id, date, minutes, topic, done, source").gte("date", today).order("date"),
  ]);
  const subj = new Map(subjects.map((s) => [s.id, s]));
  const exams = assessments.filter((a) => a.kind === "exam" && a.status === "pending" && a.due_on > today);
  const plannerExams: PlannerExam[] = exams.map((e) => {
    const own: Record<string, number> = {};
    for (const b of blocks ?? []) if (b.assessment_id === e.id && !b.done) own[b.date] = (own[b.date] ?? 0) + b.minutes;
    return { id: e.id, title: e.title, subject: subj.get(e.subject_id)?.name ?? "", color: subj.get(e.subject_id)?.color ?? "var(--color-accent)", due_on: e.due_on, ownBlocks: own };
  });
  const byExam = new Map<string, typeof blocks>();
  for (const b of blocks ?? []) {
    const k = b.assessment_id ?? "manual";
    byExam.set(k, [...(byExam.get(k) ?? []), b]);
  }

  return (
    <div className="flex flex-col gap-5">
      <Card>
        <CardTitle>{t("title")}</CardTitle>
        <p className="mb-4 text-sm text-muted">{t("intro")}</p>
        <ExamPlanner exams={plannerExams} today={today} free={profile.free_minutes} committed={committed} />
      </Card>
      <AiPlan exams={plannerExams.map((e) => ({ id: e.id, label: `${e.subject} · ${e.title}` }))} pro={await isPro()} consent={!!profile.ai_consent_at} />
      <Card>
        <CardTitle>{t("scheduled")}</CardTitle>
        {byExam.size ? (
          <div className="flex flex-col gap-5">
            {[...byExam.entries()].map(([id, list]) => {
              const exam = assessments.find((a) => a.id === id);
              return (
                <section key={id}>
                  <h3 className="mb-2 text-sm font-medium">
                    {exam ? `${subj.get(exam.subject_id)?.name ?? ""} · ${exam.title}` : t("manual")}
                  </h3>
                  <ul className="divide-y divide-border">
                    {list!.map((b) => {
                      const label = `${f.dateTime(new Date(`${b.date}T12:00:00Z`), { weekday: "short", day: "numeric", month: "short" })} · ${b.minutes} min`;
                      return (
                        <li key={b.id} className="flex items-center gap-3 py-2 text-sm">
                          <BlockCheck id={b.id} done={b.done} label={t("markDone", { block: label })} />
                          <span className={b.done ? "flex-1 text-muted line-through" : "flex-1"}>{label}{b.topic ? ` — ${b.topic}` : ""}</span>
                          {b.source === "ai" && <span className="rounded bg-accent-soft px-1.5 text-xs text-accent">IA</span>}
                          <form action={deleteStudyBlock}>
                            <input type="hidden" name="id" value={b.id} />
                            <button type="submit" className="rounded p-1 text-muted hover:text-danger" aria-label={t("deleteBlock", { block: label })}>
                              <Trash2 className="size-4" strokeWidth={1.75} aria-hidden />
                            </button>
                          </form>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              );
            })}
          </div>
        ) : <p className="text-sm text-muted">{t("none")}</p>}
      </Card>
    </div>
  );
}
