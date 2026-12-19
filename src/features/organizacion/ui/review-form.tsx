"use client";

import { useTranslations } from "next-intl";
import { ActionForm } from "@/components/ui/action-form";
import { Field } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { textareaClass } from "@/components/ui/styles";
import { saveWeeklyReview } from "../task-actions";

const QUESTIONS = ["wentWell", "change", "focus"] as const;

export function ReviewForm({ weekStart, answers, planned, free, overloaded }: {
  weekStart: string; answers: Record<string, string>; planned: number; free: number; overloaded: boolean;
}) {
  const t = useTranslations("org.review");
  return (
    <ActionForm action={saveWeeklyReview} successMessage={t("saved")} className="flex flex-col gap-4">
      <input type="hidden" name="week_start" value={weekStart} />
      <input type="hidden" name="planned_min" value={planned} />
      <input type="hidden" name="free_min" value={free} />
      <input type="hidden" name="overloaded" value={overloaded ? "1" : "0"} />
      {QUESTIONS.map((q) => (
        <Field key={q} id={`rv-${q}`} label={t(`q.${q}`)}>
          <textarea id={`rv-${q}`} name={q} rows={2} maxLength={500} defaultValue={answers[q] ?? ""} className={textareaClass} />
        </Field>
      ))}
      <div><SubmitButton>{t("save")}</SubmitButton></div>
    </ActionForm>
  );
}
