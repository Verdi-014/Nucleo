import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Card, CardTitle } from "@/components/ui/card";
import { requireReadyUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { getAssessments, getWeeklyStudyMinutes, type Subject } from "@/features/estudios/queries";
import { SubjectForm } from "@/features/estudios/ui/subject-form";
import { GradeCalculator } from "@/features/estudios/ui/calculator";
import { AssessmentForm } from "@/features/estudios/ui/assessment-form";
import { AssessmentRow } from "@/features/estudios/ui/assessment-row";
import { deleteSubject } from "@/features/estudios/actions";
import { SubmitButton } from "@/components/ui/submit-button";
import { userToday } from "@/lib/today";

export default async function SubjectPage({ params }: PageProps<"/estudios/asignaturas/[id]">) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const { profile } = await requireReadyUser();
  const supabase = await createClient();
  const { data } = await supabase.from("subjects").select("id, name, color, teacher, target_grade, schedule").eq("id", id).maybeSingle();
  if (!data) notFound();
  const subject = { ...data, target_grade: data.target_grade != null ? Number(data.target_grade) : null } as Subject;
  const t = await getTranslations("study");
  const today = userToday(profile);
  const [assessments, weekly, notes] = await Promise.all([
    getAssessments(id),
    getWeeklyStudyMinutes(profile.timezone),
    supabase.from("notes").select("id, title").eq("subject_id", id).order("updated_at", { ascending: false }).limit(5),
  ]);
  const minutes = weekly.bySubject.get(id) ?? 0;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center gap-3">
        <span className="size-4 rounded-full" style={{ background: subject.color }} aria-hidden />
        <h2 className="text-xl font-semibold">{subject.name}</h2>
        <span className="ml-auto text-sm text-muted">{t("subject.hoursWeek", { hours: (minutes / 60).toLocaleString("es-ES", { maximumFractionDigits: 1 }) })}</span>
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Card>
          <CardTitle>{t("nav.assessments")}</CardTitle>
          {assessments.length === 0 ? (
            <p className="text-sm text-muted">{t("assessment.empty")}</p>
          ) : (
            <ul className="divide-y divide-border">
              {assessments.map((a) => <AssessmentRow key={a.id} a={a} today={today} />)}
            </ul>
          )}
          <details className="mt-4 border-t border-border pt-4">
            <summary className="cursor-pointer text-sm font-medium text-accent">{t("assessment.new")}</summary>
            <div className="mt-3"><AssessmentForm subjects={[subject]} subjectId={subject.id} /></div>
          </details>
        </Card>
        <Card>
          <CardTitle>{t("calc.title")}</CardTitle>
          <GradeCalculator items={assessments} target={subject.target_grade} />
        </Card>
      </div>

      <Card>
        <CardTitle action={<Link href="/estudios/notas" className="text-sm text-accent hover:underline">{t("notes.all")}</Link>}>{t("nav.notes")}</CardTitle>
        {notes.data?.length ? (
          <ul className="flex flex-col gap-1">
            {notes.data.map((n) => <li key={n.id}><Link href={`/estudios/notas/${n.id}`} className="text-sm hover:underline">{n.title}</Link></li>)}
          </ul>
        ) : <p className="text-sm text-muted">{t("notes.empty")}</p>}
      </Card>

      <Card>
        <CardTitle>{t("subject.edit")}</CardTitle>
        <SubjectForm subject={subject} />
        <form action={deleteSubject} className="mt-6 border-t border-border pt-4">
          <input type="hidden" name="id" value={subject.id} />
          <SubmitButton variant="danger" size="sm">{t("subject.delete")}</SubmitButton>
          <p className="mt-2 text-xs text-muted">{t("subject.deleteHint")}</p>
        </form>
      </Card>
    </div>
  );
}
