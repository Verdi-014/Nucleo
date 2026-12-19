import { getTranslations } from "next-intl/server";
import { Card, CardTitle } from "@/components/ui/card";
import { requireReadyUser } from "@/lib/auth/session";
import { getAssessments, getSubjects } from "@/features/estudios/queries";
import { AssessmentForm } from "@/features/estudios/ui/assessment-form";
import { AssessmentRow } from "@/features/estudios/ui/assessment-row";
import { userToday } from "@/lib/today";

export const metadata = { title: "Evaluaciones" };

export default async function AssessmentsPage() {
  const { profile } = await requireReadyUser();
  const t = await getTranslations("study");
  const today = userToday(profile);
  const [subjects, assessments] = await Promise.all([getSubjects(), getAssessments()]);
  const byId = new Map(subjects.map((s) => [s.id, s]));
  const upcoming = assessments.filter((a) => a.grade == null && a.due_on >= today);
  const past = assessments.filter((a) => !(a.grade == null && a.due_on >= today)).reverse();

  return (
    <div className="flex flex-col gap-5">
      <Card>
        <CardTitle>{t("assessment.new")}</CardTitle>
        {subjects.length ? <AssessmentForm subjects={subjects} /> : <p className="text-sm text-muted">{t("assessment.needSubject")}</p>}
      </Card>
      <Card>
        <CardTitle>{t("assessment.upcoming")}</CardTitle>
        {upcoming.length ? (
          <ul className="divide-y divide-border">{upcoming.map((a) => <AssessmentRow key={a.id} a={a} subject={byId.get(a.subject_id)} today={today} />)}</ul>
        ) : <p className="text-sm text-muted">{t("assessment.noUpcoming")}</p>}
      </Card>
      {past.length > 0 && (
        <Card>
          <CardTitle>{t("assessment.past")}</CardTitle>
          <ul className="divide-y divide-border">{past.map((a) => <AssessmentRow key={a.id} a={a} subject={byId.get(a.subject_id)} today={today} />)}</ul>
        </Card>
      )}
    </div>
  );
}
