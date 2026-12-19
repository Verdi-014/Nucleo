"use client";

import { useTranslations } from "next-intl";
import { ActionForm } from "@/components/ui/action-form";
import { Field, Input, Select } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { createAssessment, updateAssessment } from "../actions";
import { ASSESSMENT_KINDS } from "../constants";
import type { Assessment } from "../queries";

export function AssessmentForm({ subjects, subjectId }: { subjects: { id: string; name: string }[]; subjectId?: string }) {
  const t = useTranslations("study.assessment");
  const sfx = subjectId ?? "all";
  return (
    <ActionForm action={createAssessment} resetOnSuccess className="grid gap-3 sm:grid-cols-6">
      {subjectId ? (
        <input type="hidden" name="subject_id" value={subjectId} />
      ) : (
        <Field id={`a-subject-${sfx}`} label={t("subject")} className="sm:col-span-2">
          <Select id={`a-subject-${sfx}`} name="subject_id" required>
            {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </Select>
        </Field>
      )}
      <Field id={`a-title-${sfx}`} label={t("title")} className={subjectId ? "sm:col-span-3" : "sm:col-span-4"}>
        <Input id={`a-title-${sfx}`} name="title" required maxLength={120} placeholder={t("titlePlaceholder")} />
      </Field>
      <Field id={`a-kind-${sfx}`} label={t("kind")} className="sm:col-span-2">
        <Select id={`a-kind-${sfx}`} name="kind" defaultValue="exam">
          {ASSESSMENT_KINDS.map((k) => <option key={k} value={k}>{t(`kinds.${k}`)}</option>)}
        </Select>
      </Field>
      <Field id={`a-date-${sfx}`} label={t("date")} className="sm:col-span-2">
        <Input id={`a-date-${sfx}`} name="due_on" type="date" required />
      </Field>
      <Field id={`a-weight-${sfx}`} label={t("weight")} className="sm:col-span-1">
        <Input id={`a-weight-${sfx}`} name="weight" type="number" min={0} max={100} step={1} required defaultValue={20} />
      </Field>
      <label className="flex items-center gap-2 self-end pb-3 text-sm sm:col-span-2">
        <input type="checkbox" name="is_final" className="size-5 accent-[var(--accent)]" /> {t("isFinal")}
      </label>
      <div className="sm:col-span-6">
        <SubmitButton>{t("add")}</SubmitButton>
      </div>
    </ActionForm>
  );
}

export function GradeInput({ assessment }: { assessment: Assessment }) {
  const t = useTranslations("study.assessment");
  return (
    <ActionForm action={updateAssessment} className="flex items-center gap-2" showSaved={false}>
      <input type="hidden" name="id" value={assessment.id} />
      <Input
        name="grade"
        type="number"
        min={0}
        max={10}
        step={0.01}
        defaultValue={assessment.grade ?? ""}
        aria-label={t("gradeFor", { title: assessment.title })}
        placeholder="—"
        className="h-9 w-20 text-center"
      />
      <SubmitButton size="sm" variant="secondary">{t("saveGrade")}</SubmitButton>
    </ActionForm>
  );
}
