"use client";

import { useTranslations } from "next-intl";
import { Card, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CrisisNotice } from "@/components/crisis-notice";
import { AiBadge, AiGate, AiStatus } from "./ai-gate";
import { useAi } from "./use-ai";

type Reflection = { crisis: boolean; reflection: string; suggestions: string[] };

/** Reflexión breve con IA sobre el check-in de hoy. Nunca diagnostica; ante riesgo, recursos de ayuda. */
export function AiReflection({ pro, consent, hasCheckin }: { pro: boolean; consent: boolean; hasCheckin: boolean }) {
  const t = useTranslations("ai.reflection");
  const { state, run } = useAi<Reflection>("/api/ai/reflexion");
  return (
    <Card>
      <CardTitle action={<AiBadge />}>{t("title")}</CardTitle>
      <AiGate pro={pro} consent={consent}>
        <div className="flex flex-col gap-3">
          <p className="text-sm text-muted">{t("intro")}</p>
          <div><Button variant="secondary" disabled={!hasCheckin || state.status === "loading"} onClick={() => run({})}>{t("button")}</Button></div>
          {!hasCheckin && <p className="text-xs text-muted">{t("needCheckin")}</p>}
          <AiStatus state={state} />
          {state.status === "done" && (state.data.crisis ? <CrisisNotice /> : (
            <div className="flex flex-col gap-2 rounded-lg bg-surface-2 p-4 text-sm" aria-live="polite">
              <p>{state.data.reflection}</p>
              {state.data.suggestions.length > 0 && <ul className="list-disc pl-5">{state.data.suggestions.map((s, i) => <li key={i}>{s}</li>)}</ul>}
            </div>
          ))}
          <p className="text-xs text-muted">{t("disclaimer")}</p>
        </div>
      </AiGate>
    </Card>
  );
}
