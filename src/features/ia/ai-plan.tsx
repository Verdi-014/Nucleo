"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Card, CardTitle, Alert } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/field";
import { ActionStatus } from "@/components/ui/action-form";
import { textareaClass } from "@/components/ui/styles";
import type { ActionResult } from "@/lib/actions";
import { saveStudyPlan } from "@/features/estudios/actions";
import { AiBadge, AiGate, AiStatus } from "./ai-gate";
import { useAi } from "./use-ai";

type Plan = { blocks: { date: string; minutes: number; topic: string }[]; advice: string; shortfall: number };
const fmt = (iso: string) => new Intl.DateTimeFormat("es-ES", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${iso}T12:00:00Z`));

/** Plan de estudio propuesto por la IA; el usuario lo revisa antes de guardarlo. */
export function AiPlan({ exams, pro, consent }: { exams: { id: string; label: string }[]; pro: boolean; consent: boolean }) {
  const t = useTranslations("ai.plan");
  const router = useRouter();
  const [examId, setExamId] = useState(exams[0]?.id ?? "");
  const [hours, setHours] = useState(6);
  const [topics, setTopics] = useState("");
  const [saved, setSaved] = useState<ActionResult>({});
  const [pending, start] = useTransition();
  const { state, run } = useAi<Plan>("/api/ai/plan-estudio");
  if (!exams.length) return null;
  return (
    <Card>
      <CardTitle action={<AiBadge />}>{t("title")}</CardTitle>
      <AiGate pro={pro} consent={consent}>
        <div className="flex flex-col gap-3">
          <div className="grid gap-3 sm:grid-cols-[2fr_1fr]">
            <Field id="ai-exam" label={t("exam")}>
              <Select id="ai-exam" value={examId} onChange={(e) => setExamId(e.target.value)}>
                {exams.map((e) => <option key={e.id} value={e.id}>{e.label}</option>)}
              </Select>
            </Field>
            <Field id="ai-hours" label={t("hours")}>
              <Input id="ai-hours" type="number" min={0.5} max={80} step={0.5} value={hours} onChange={(e) => setHours(Number(e.target.value) || 0)} />
            </Field>
          </div>
          <Field id="ai-topics" label={t("topics")} hint={t("topicsHint")}>
            <textarea id="ai-topics" rows={3} maxLength={1000} value={topics} onChange={(e) => setTopics(e.target.value)} className={textareaClass} />
          </Field>
          <div>
            <Button variant="secondary" disabled={state.status === "loading" || hours < 0.5} onClick={() => { setSaved({}); void run({ assessmentId: examId, hours, topics: topics || undefined }); }}>
              {t("propose")}
            </Button>
          </div>
          <AiStatus state={state} />
          {state.status === "done" && (
            <div className="flex flex-col gap-3">
              {state.data.blocks.length ? (
                <ol className="flex flex-col divide-y divide-border text-sm" aria-label={t("proposal")}>
                  {state.data.blocks.map((b, i) => (
                    <li key={i} className="flex gap-3 py-1.5"><span className="w-28 text-muted">{fmt(b.date)}</span><span className="w-16 tabular-nums">{b.minutes} min</span><span className="flex-1">{b.topic}</span></li>
                  ))}
                </ol>
              ) : <p className="text-sm text-muted">{t("noRoom")}</p>}
              {state.data.advice && <p className="text-sm">{state.data.advice}</p>}
              {state.data.shortfall > 0 && <Alert tone="warning">{t("shortfall", { minutes: state.data.shortfall })}</Alert>}
              {state.data.blocks.length > 0 && (
                <div>
                  <Button disabled={pending} onClick={() => start(async () => {
                    if (state.status !== "done") return;
                    const r = await saveStudyPlan({ assessmentId: examId, blocks: state.data.blocks, source: "ai", replace: true });
                    setSaved(r);
                    router.refresh();
                  })}>{t("save")}</Button>
                </div>
              )}
              <ActionStatus state={saved} successMessage={t("saved")} />
            </div>
          )}
        </div>
      </AiGate>
    </Card>
  );
}
