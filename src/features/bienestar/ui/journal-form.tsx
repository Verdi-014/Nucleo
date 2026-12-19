"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { ActionForm } from "@/components/ui/action-form";
import { Field } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { textareaClass } from "@/components/ui/styles";
import { CrisisNotice } from "@/components/crisis-notice";
import { saveJournal } from "../actions";

export function JournalForm({ prompt }: { prompt: string }) {
  const t = useTranslations("wellness.journal");
  const [crisis, setCrisis] = useState(false);
  return (
    <div className="flex flex-col gap-4">
      {crisis && <CrisisNotice />}
      <ActionForm action={saveJournal} resetOnSuccess successMessage={t("saved")}
        onSuccess={(r) => setCrisis(!!(r.data as { crisis?: boolean } | undefined)?.crisis)} className="flex flex-col gap-3">
        <Field id="journal-body" label={t("label")} hint={prompt}>
          <textarea id="journal-body" name="body" rows={5} required maxLength={2000} className={textareaClass} />
        </Field>
        <div><SubmitButton>{t("save")}</SubmitButton></div>
      </ActionForm>
    </div>
  );
}
