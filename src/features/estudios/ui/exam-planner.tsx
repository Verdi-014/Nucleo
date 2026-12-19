"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useFormatter, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/field";
import { Alert } from "@/components/ui/card";
import { ActionStatus } from "@/components/ui/action-form";
import type { ActionResult } from "@/lib/actions";
import { planExamReview } from "@/lib/domain/exam-plan";
import { saveStudyPlan } from "../actions";

export type PlannerExam = { id: string; title: string; subject: string; color: string; due_on: string; ownBlocks: Record<string, number> };

/**
 * Planificador determinista: reparte las horas de repaso entre hoy y la víspera
 * del examen según el tiempo libre (perfil) menos lo ya comprometido.
 */
export function ExamPlanner({ exams, today, free, committed }: { exams: PlannerExam[]; today: string; free: number[]; committed: Record<string, number> }) {
  const t = useTranslations("study.plan");
  const f = useFormatter();
  const [examId, setExamId] = useState(exams[0]?.id ?? "");
  const [hours, setHours] = useState(6);
  const [result, setResult] = useState<ActionResult>({});
  const [pending, start] = useTransition();
  const router = useRouter();
  const exam = exams.find((e) => e.id === examId);

  const plan = useMemo(() => {
    if (!exam) return null;
    return planExamReview({
      today,
      examDate: exam.due_on,
      totalMinutes: Math.round(hours * 60),
      capacity: (d) => {
        const wd = (new Date(`${d}T00:00:00Z`).getUTCDay() + 6) % 7;
        // Lo ya comprometido, sin contar los bloques de este examen (se sustituyen)
        const used = (committed[d] ?? 0) - (exam.ownBlocks[d] ?? 0);
        return Math.min(240, Math.max(0, (free[wd] ?? 0) - used));
      },
    });
  }, [exam, hours, today, free, committed]);

  if (!exams.length) return <p className="text-sm text-muted">{t("noExams")}</p>;

  const save = () =>
    start(async () => {
      if (!exam || !plan?.blocks.length) return;
      setResult(await saveStudyPlan({ assessmentId: exam.id, blocks: plan.blocks.map((b) => ({ ...b, topic: t("blockTopic") })), source: "plan", replace: true }));
      router.refresh();
    });

  const max = Math.max(60, ...(plan?.blocks.map((b) => b.minutes) ?? []));
  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-3 sm:grid-cols-[2fr_1fr]">
        <Field id="plan-exam" label={t("exam")}>
          <Select id="plan-exam" value={examId} onChange={(e) => { setExamId(e.target.value); setResult({}); }}>
            {exams.map((e) => (
              <option key={e.id} value={e.id}>{e.subject} · {e.title} ({f.dateTime(new Date(`${e.due_on}T12:00:00Z`), { day: "numeric", month: "short" })})</option>
            ))}
          </Select>
        </Field>
        <Field id="plan-hours" label={t("hours")} hint={t("hoursHint")}>
          <Input id="plan-hours" type="number" min={0.5} max={80} step={0.5} value={hours} onChange={(e) => { setHours(Number(e.target.value) || 0); setResult({}); }} />
        </Field>
      </div>
      {plan && (
        <>
          {plan.blocks.length ? (
            <ol className="flex flex-col gap-1.5" aria-label={t("preview")}>
              {plan.blocks.map((b) => (
                <li key={b.date} className="grid grid-cols-[7.5rem_1fr_3.5rem] items-center gap-3 text-sm">
                  <span className="text-muted">{f.dateTime(new Date(`${b.date}T12:00:00Z`), { weekday: "short", day: "numeric", month: "short" })}</span>
                  <span className="h-2 rounded-full bg-surface-2" aria-hidden>
                    <span className="block h-2 rounded-full" style={{ width: `${(b.minutes / max) * 100}%`, background: exam?.color }} />
                  </span>
                  <span className="text-right tabular-nums">{b.minutes} min</span>
                </li>
              ))}
            </ol>
          ) : <p className="text-sm text-muted">{t("noDays")}</p>}
          {plan.shortfall > 0 && <Alert tone="warning">{t("shortfall", { minutes: plan.shortfall })}</Alert>}
          <div className="flex flex-wrap items-center gap-3">
            <Button onClick={save} disabled={pending || !plan.blocks.length}>{t("save")}</Button>
            <p className="text-xs text-muted">{t("replaceHint")}</p>
          </div>
          <ActionStatus state={result} successMessage={t("saved")} />
        </>
      )}
    </div>
  );
}
