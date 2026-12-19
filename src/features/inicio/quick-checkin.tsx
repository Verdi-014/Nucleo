"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { ActionForm } from "@/components/ui/action-form";
import { Scale } from "@/components/ui/scale";
import { Input } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { saveCheckin } from "@/features/bienestar/checkin-actions";

type Checkin = { mood: number | null; energy: number | null; sleep: number | null };

export function QuickCheckin({ checkin }: { checkin: Checkin }) {
  const t = useTranslations("checkin");
  const done = checkin.mood != null && checkin.energy != null;
  const [editing, setEditing] = useState(!done);

  if (!editing)
    return (
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm">
          {t("summary", { energy: checkin.energy ?? "–", mood: checkin.mood ?? "–" })}
          {checkin.sleep != null && <> · {t("sleepSummary", { hours: checkin.sleep })}</>}
        </p>
        <button type="button" onClick={() => setEditing(true)} className="text-sm text-accent hover:underline">
          {t("edit")}
        </button>
      </div>
    );

  return (
    <ActionForm action={saveCheckin} className="flex flex-col gap-4" onSuccess={() => setEditing(false)} showSaved={false}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Scale name="energy" legend={t("energy")} defaultValue={checkin.energy} lowLabel={t("low")} highLabel={t("high")} />
        <Scale name="mood" legend={t("mood")} defaultValue={checkin.mood} lowLabel={t("low")} highLabel={t("high")} />
      </div>
      <div className="flex items-end gap-3">
        <label className="flex flex-1 flex-col gap-1.5 text-sm font-medium">
          {t("sleepQuestion")}
          <Input name="sleep" type="number" min={0} max={16} step={0.5} inputMode="decimal" defaultValue={checkin.sleep ?? ""} placeholder="7.5" />
        </label>
        <SubmitButton>{t("save")}</SubmitButton>
      </div>
    </ActionForm>
  );
}
