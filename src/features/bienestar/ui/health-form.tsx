"use client";

import { useOptimistic, useTransition } from "react";
import { useTranslations } from "next-intl";
import { Minus, Plus, GlassWater } from "lucide-react";
import { ActionForm } from "@/components/ui/action-form";
import { Field, Input } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { addWater, saveHealthLog } from "../actions";
import { MEALS } from "../constants";

type Log = { sleep_hours: number | null; water_glasses: number | null; movement_min: number | null; meals: Record<string, boolean> } | null;

export function WaterCounter({ glasses, goal = 8 }: { glasses: number; goal?: number }) {
  const t = useTranslations("wellness.physical");
  const [value, setValue] = useOptimistic(glasses);
  const [, start] = useTransition();
  const change = (d: 1 | -1) => start(async () => { setValue(Math.max(0, value + d)); await addWater(d); });
  return (
    <div className="flex items-center gap-3">
      <button type="button" onClick={() => change(-1)} disabled={value <= 0} className="rounded-full border border-border-strong p-2 hover:bg-surface-2 disabled:opacity-40" aria-label={t("waterLess")}>
        <Minus className="size-4" aria-hidden />
      </button>
      <div className="flex flex-1 flex-col items-center gap-1">
        <p className="text-2xl font-semibold tabular-nums" aria-live="polite">{t("glasses", { count: value })}</p>
        <div className="flex gap-1" aria-hidden>
          {Array.from({ length: goal }, (_, i) => (
            <GlassWater key={i} className={i < value ? "size-4 text-accent" : "size-4 text-border-strong"} strokeWidth={1.75} />
          ))}
        </div>
      </div>
      <button type="button" onClick={() => change(1)} className="rounded-full border border-border-strong p-2 hover:bg-surface-2" aria-label={t("waterMore")}>
        <Plus className="size-4" aria-hidden />
      </button>
    </div>
  );
}

export function HealthForm({ log }: { log: Log }) {
  const t = useTranslations("wellness.physical");
  return (
    <ActionForm action={saveHealthLog} className="flex flex-col gap-4">
      {/* el agua se guarda con el contador; aquí se conserva su valor */}
      <input type="hidden" name="water_glasses" value={log?.water_glasses ?? ""} />
      <div className="grid grid-cols-2 gap-3">
        <Field id="h-sleep" label={t("sleep")}>
          <Input id="h-sleep" name="sleep_hours" type="number" min={0} max={16} step={0.5} defaultValue={log?.sleep_hours ?? ""} />
        </Field>
        <Field id="h-move" label={t("movement")}>
          <Input id="h-move" name="movement_min" type="number" min={0} max={600} step={5} defaultValue={log?.movement_min ?? ""} />
        </Field>
      </div>
      <fieldset>
        <legend className="mb-2 text-sm font-medium">{t("meals")}</legend>
        <div className="flex flex-wrap gap-2">
          {MEALS.map((m) => (
            <label key={m} className="cursor-pointer">
              <input type="checkbox" name="meals" value={m} defaultChecked={!!log?.meals?.[m]} className="peer sr-only" />
              <span className="inline-flex rounded-full border border-border-strong px-3 py-1.5 text-sm peer-checked:border-accent peer-checked:bg-accent-soft peer-checked:text-accent peer-focus-visible:outline-2 peer-focus-visible:outline-accent">
                {t(`meal.${m}`)}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <div><SubmitButton>{t("save")}</SubmitButton></div>
    </ActionForm>
  );
}
