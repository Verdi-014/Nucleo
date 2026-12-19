"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { ActionForm } from "@/components/ui/action-form";
import { Field } from "@/components/ui/field";
import { Scale } from "@/components/ui/scale";
import { SubmitButton } from "@/components/ui/submit-button";
import { textareaClass } from "@/components/ui/styles";
import { CrisisNotice } from "@/components/crisis-notice";
import { saveCheckin } from "../checkin-actions";

type Values = { mood: number | null; energy: number | null; stress: number | null; note: string | null };

export function CheckinForm({ values }: { values: Values | null }) {
  const t = useTranslations("checkin");
  const tw = useTranslations("wellness.mental");
  const [crisis, setCrisis] = useState(false);
  return (
    <div className="flex flex-col gap-4">
      {crisis && <CrisisNotice />}
      <ActionForm action={saveCheckin} onSuccess={(r) => setCrisis(!!(r.data as { crisis?: boolean } | undefined)?.crisis)} className="flex flex-col gap-4">
        <div className="grid gap-4 sm:grid-cols-3">
          <Scale name="mood" legend={t("mood")} defaultValue={values?.mood} lowLabel={t("low")} highLabel={t("high")} />
          <Scale name="energy" legend={t("energy")} defaultValue={values?.energy} lowLabel={t("low")} highLabel={t("high")} />
          <Scale name="stress" legend={t("stress")} defaultValue={values?.stress} lowLabel={t("stressLow")} highLabel={t("stressHigh")} />
        </div>
        <Field id="checkin-note" label={tw("note")} hint={tw("noteHint")}>
          <textarea id="checkin-note" name="note" rows={3} maxLength={500} defaultValue={values?.note ?? ""} className={textareaClass} />
        </Field>
        <div><SubmitButton>{t("save")}</SubmitButton></div>
      </ActionForm>
    </div>
  );
}
