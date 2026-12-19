"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Plus, X } from "lucide-react";
import { ActionForm } from "@/components/ui/action-form";
import { Field, Input, Select } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { Button } from "@/components/ui/button";
import { saveSubject } from "../actions";
import { SUBJECT_COLORS } from "../constants";
import type { Subject } from "../queries";

type Slot = { weekday: number; start: string; end: string; room?: string };

export function SubjectForm({ subject, onDone }: { subject?: Subject; onDone?: () => void }) {
  const t = useTranslations("study.subject");
  const days = useTranslations("weekdays");
  const longDays = days.raw("long") as string[];
  const [slots, setSlots] = useState<Slot[]>(subject?.schedule ?? []);
  const [color, setColor] = useState(subject?.color ?? SUBJECT_COLORS[0]);
  const idp = subject?.id ?? "new";

  return (
    <ActionForm action={saveSubject} resetOnSuccess={!subject} onSuccess={() => { if (!subject) setSlots([]); onDone?.(); }} className="flex flex-col gap-4">
      {subject && <input type="hidden" name="id" value={subject.id} />}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id={`name-${idp}`} label={t("name")}>
          <Input id={`name-${idp}`} name="name" required maxLength={80} defaultValue={subject?.name} />
        </Field>
        <Field id={`teacher-${idp}`} label={t("teacher")}>
          <Input id={`teacher-${idp}`} name="teacher" maxLength={80} defaultValue={subject?.teacher ?? ""} />
        </Field>
        <Field id={`target-${idp}`} label={t("target")} hint={t("targetHint")}>
          <Input id={`target-${idp}`} name="target_grade" type="number" min={0} max={10} step={0.1} defaultValue={subject?.target_grade ?? ""} />
        </Field>
        <fieldset>
          <legend className="mb-1.5 text-sm font-medium">{t("color")}</legend>
          <input type="hidden" name="color" value={color} />
          <div className="flex flex-wrap gap-2">
            {SUBJECT_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setColor(c)}
                aria-label={t("colorOption", { color: c })}
                aria-pressed={color === c}
                className="size-8 rounded-full border-2 border-transparent aria-pressed:border-fg"
                style={{ background: c }}
              />
            ))}
          </div>
        </fieldset>
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-sm font-medium">{t("schedule")}</legend>
        {slots.length === 0 && <p className="text-sm text-muted">{t("noSchedule")}</p>}
        {slots.map((s, i) => (
          <div key={i} className="grid grid-cols-[1fr_auto_auto_auto] items-center gap-2 sm:grid-cols-[1fr_auto_auto_1fr_auto]">
            <Select name="weekday" aria-label={t("weekday")} defaultValue={s.weekday}>
              {longDays.map((d, idx) => <option key={d} value={idx}>{d}</option>)}
            </Select>
            <Input name="start" type="time" aria-label={t("start")} defaultValue={s.start} required className="w-28" />
            <Input name="end" type="time" aria-label={t("end")} defaultValue={s.end} required className="w-28" />
            <Input name="room" aria-label={t("room")} placeholder={t("room")} defaultValue={s.room ?? ""} maxLength={30} className="hidden sm:block" />
            <Button variant="ghost" size="sm" aria-label={t("removeSlot")} onClick={() => setSlots(slots.filter((_, j) => j !== i))}>
              <X className="size-4" aria-hidden />
            </Button>
          </div>
        ))}
        <div>
          <Button variant="secondary" size="sm" onClick={() => setSlots([...slots, { weekday: 0, start: "09:00", end: "10:00" }])}>
            <Plus className="size-4" aria-hidden /> {t("addSlot")}
          </Button>
        </div>
      </fieldset>

      <div>
        <SubmitButton>{subject ? t("save") : t("create")}</SubmitButton>
      </div>
    </ActionForm>
  );
}
