"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { ActionForm } from "@/components/ui/action-form";
import { Field, Input, Select } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { textareaClass } from "@/components/ui/styles";
import type { Recurrence } from "@/lib/domain/recurrence";
import { addSubtask, saveTask } from "../task-actions";

type EditableTask = {
  id: string;
  title: string;
  notes: string | null;
  priority: number;
  due_on: string | null;
  estimated_min: number | null;
  subject_id: string | null;
  recurrence: Recurrence | null;
};

export function TaskForm({ subjects, task, defaultDue, onDone }: {
  subjects: { id: string; name: string }[];
  task?: EditableTask;
  defaultDue?: string;
  onDone?: () => void;
}) {
  const t = useTranslations("org.form");
  const tw = useTranslations("weekdays");
  const p = task?.id ?? "new";
  const [freq, setFreq] = useState<string>(task?.recurrence?.freq ?? "none");
  const weekdays = task?.recurrence?.freq === "weekly" ? task.recurrence.weekdays : [];
  const short = tw.raw("short") as string[];

  return (
    <ActionForm action={saveTask} resetOnSuccess={!task} onSuccess={() => { if (!task) setFreq("none"); onDone?.(); }} className="flex flex-col gap-3">
      {task && <input type="hidden" name="id" value={task.id} />}
      <Field id={`title-${p}`} label={t("title")}>
        <Input id={`title-${p}`} name="title" required maxLength={200} defaultValue={task?.title} placeholder={t("titlePlaceholder")} />
      </Field>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Field id={`due-${p}`} label={t("due")}>
          <Input id={`due-${p}`} name="due_on" type="date" defaultValue={task?.due_on ?? defaultDue ?? ""} />
        </Field>
        <Field id={`prio-${p}`} label={t("priority")}>
          <Select id={`prio-${p}`} name="priority" defaultValue={String(task?.priority ?? 2)}>
            <option value="3">{t("prio3")}</option>
            <option value="2">{t("prio2")}</option>
            <option value="1">{t("prio1")}</option>
          </Select>
        </Field>
        <Field id={`est-${p}`} label={t("estimate")}>
          <Input id={`est-${p}`} name="estimated_min" type="number" min={0} max={960} step={5} defaultValue={task?.estimated_min ?? ""} placeholder="30" />
        </Field>
        <Field id={`subj-${p}`} label={t("subject")}>
          <Select id={`subj-${p}`} name="subject_id" defaultValue={task?.subject_id ?? ""}>
            <option value="">—</option>
            {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </Select>
        </Field>
      </div>
      <div className="grid gap-3 sm:grid-cols-[12rem_1fr] sm:items-end">
        <Field id={`freq-${p}`} label={t("repeat")}>
          <Select id={`freq-${p}`} name="freq" value={freq} onChange={(e) => setFreq(e.target.value)}>
            <option value="none">{t("freq.none")}</option>
            <option value="daily">{t("freq.daily")}</option>
            <option value="weekly">{t("freq.weekly")}</option>
            <option value="monthly">{t("freq.monthly")}</option>
          </Select>
        </Field>
        {freq === "weekly" && (
          <fieldset className="flex flex-wrap gap-1.5">
            <legend className="sr-only">{t("weekdays")}</legend>
            {short.map((d, i) => (
              <label key={i} className="cursor-pointer">
                <input type="checkbox" name="weekdays" value={i} defaultChecked={weekdays.includes(i)} className="peer sr-only" />
                <span className="flex size-9 items-center justify-center rounded-full border border-border-strong text-sm peer-checked:border-accent peer-checked:bg-accent peer-checked:text-accent-fg peer-focus-visible:outline-2 peer-focus-visible:outline-accent">{d}</span>
              </label>
            ))}
          </fieldset>
        )}
      </div>
      <Field id={`notes-${p}`} label={t("notes")}>
        <textarea id={`notes-${p}`} name="notes" rows={2} maxLength={2000} defaultValue={task?.notes ?? ""} className={textareaClass} />
      </Field>
      <div><SubmitButton>{task ? t("save") : t("create")}</SubmitButton></div>
    </ActionForm>
  );
}

export function SubtaskForm({ parentId }: { parentId: string }) {
  const t = useTranslations("org.form");
  return (
    <ActionForm action={addSubtask} resetOnSuccess showSaved={false} className="flex gap-2">
      <input type="hidden" name="parent_id" value={parentId} />
      <label htmlFor={`sub-${parentId}`} className="sr-only">{t("subtask")}</label>
      <Input id={`sub-${parentId}`} name="title" required maxLength={200} placeholder={t("subtaskPlaceholder")} className="h-9 text-sm" />
      <SubmitButton size="sm" variant="secondary">{t("add")}</SubmitButton>
    </ActionForm>
  );
}
