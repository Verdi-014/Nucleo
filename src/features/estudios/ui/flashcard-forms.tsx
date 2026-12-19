"use client";

import { useTranslations } from "next-intl";
import { ActionForm } from "@/components/ui/action-form";
import { Field, Input, Select } from "@/components/ui/field";
import { textareaClass } from "@/components/ui/styles";
import { SubmitButton } from "@/components/ui/submit-button";
import { addCard, createDeck } from "../actions";

export function DeckForm({ subjects }: { subjects: { id: string; name: string }[] }) {
  const t = useTranslations("study.cards");
  return (
    <ActionForm action={createDeck} resetOnSuccess className="grid gap-3 sm:grid-cols-[2fr_1fr_auto] sm:items-end">
      <Field id="deck-name" label={t("deckName")}>
        <Input id="deck-name" name="name" required maxLength={80} />
      </Field>
      <Field id="deck-subject" label={t("subject")}>
        <Select id="deck-subject" name="subject_id" defaultValue="">
          <option value="">—</option>
          {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </Select>
      </Field>
      <SubmitButton>{t("createDeck")}</SubmitButton>
    </ActionForm>
  );
}

export function CardForm({ deckId }: { deckId: string }) {
  const t = useTranslations("study.cards");
  return (
    <ActionForm action={addCard} resetOnSuccess className="flex flex-col gap-3" successMessage={t("added")}>
      <input type="hidden" name="deck_id" value={deckId} />
      <div className="grid gap-3 sm:grid-cols-2">
        <Field id="card-front" label={t("front")}>
          <textarea id="card-front" name="front" required maxLength={500} rows={3} className={textareaClass} />
        </Field>
        <Field id="card-back" label={t("back")}>
          <textarea id="card-back" name="back" required maxLength={1000} rows={3} className={textareaClass} />
        </Field>
      </div>
      <div><SubmitButton>{t("addCard")}</SubmitButton></div>
    </ActionForm>
  );
}
