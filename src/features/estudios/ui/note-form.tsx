"use client";

import { useTranslations } from "next-intl";
import { ActionForm } from "@/components/ui/action-form";
import { Field, Input, Select } from "@/components/ui/field";
import { textareaClass } from "@/components/ui/styles";
import { SubmitButton } from "@/components/ui/submit-button";
import { saveNote } from "../actions";

type Note = { id?: string; title?: string; body?: string; subject_id?: string | null };

export function NoteForm({ note, subjects }: { note?: Note; subjects: { id: string; name: string }[] }) {
  const t = useTranslations("study.notes");
  return (
    <ActionForm action={saveNote} className="flex flex-col gap-3">
      {note?.id && <input type="hidden" name="id" value={note.id} />}
      <div className="grid gap-3 sm:grid-cols-[2fr_1fr]">
        <Field id="note-title" label={t("titleLabel")}>
          <Input id="note-title" name="title" required maxLength={120} defaultValue={note?.title} />
        </Field>
        <Field id="note-subject" label={t("subject")}>
          <Select id="note-subject" name="subject_id" defaultValue={note?.subject_id ?? ""}>
            <option value="">—</option>
            {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </Select>
        </Field>
      </div>
      <Field id="note-body" label={t("body")}>
        <textarea id="note-body" name="body" rows={16} maxLength={50000} defaultValue={note?.body} className={textareaClass} />
      </Field>
      <div><SubmitButton>{note?.id ? t("save") : t("create")}</SubmitButton></div>
    </ActionForm>
  );
}
