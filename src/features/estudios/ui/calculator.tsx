"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { neededGrade } from "@/lib/domain/grades";
import { Input } from "@/components/ui/field";
import type { Assessment } from "../queries";

/** "¿Qué nota necesito en el final?" — recalcula al cambiar el objetivo. */
export function GradeCalculator({ items, target: initialTarget }: { items: Assessment[]; target: number | null }) {
  const t = useTranslations("study.calc");
  const [target, setTarget] = useState(initialTarget ?? 5);
  if (!items.length) return <p className="text-sm text-muted">{t("empty")}</p>;
  const r = neededGrade(items.map((a) => ({ weight: a.weight, grade: a.grade, isFinal: a.is_final })), target);
  const fmt = (n: number) => n.toLocaleString("es-ES", { maximumFractionDigits: 2 });
  const onlyFinalPending = items.filter((a) => a.grade == null).every((a) => a.is_final);

  return (
    <div className="flex flex-col gap-3">
      <label className="flex items-center gap-3 text-sm">
        {t("target")}
        <Input type="number" min={0} max={10} step={0.1} value={target} onChange={(e) => setTarget(Number(e.target.value))} className="h-9 w-24" />
      </label>
      <div role="status" aria-live="polite" className="rounded-lg bg-surface-2 p-4">
        {r.status === "needed" && (
          <>
            <p className="text-sm text-muted">{onlyFinalPending ? t("neededFinal") : t("neededPending")}</p>
            <p className="text-3xl font-semibold tabular-nums">{fmt(r.needed)}</p>
            <p className="mt-1 text-xs text-muted">{t("current", { current: fmt(r.current), pending: fmt(r.pendingWeight) })}</p>
          </>
        )}
        {r.status === "achieved" && <p className="font-medium text-success">{t("achieved", { current: fmt(r.current) })}</p>}
        {r.status === "impossible" && <p className="font-medium text-danger">{t("impossible", { needed: fmt(r.needed) })}</p>}
        {r.status === "complete" && <p className="font-medium">{t("complete", { grade: fmt(r.finalGrade) })}</p>}
      </div>
      {r.warnings.map((w) => (
        <p key={w} className="text-xs text-warning">{t(`warn.${w}`)}</p>
      ))}
    </div>
  );
}
