"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { useTheme } from "next-themes";
import { Check } from "lucide-react";
import { Field, Input, Select } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import type { Profile } from "@/lib/auth/session";
import { saveGoals, savePreferences, type SaveState } from "./actions";

function Status({ state }: { state: SaveState }) {
  const t = useTranslations("app");
  if (state.error) return <p role="alert" className="text-sm text-danger">{t("errorGeneric")}</p>;
  if (state.ok)
    return (
      <p role="status" key={state.at} className="flex items-center gap-1 text-sm text-success">
        <Check className="size-4" aria-hidden /> {t("saved")}
      </p>
    );
  return null;
}

export function PreferencesForm({ profile }: { profile: Profile }) {
  const t = useTranslations("profile");
  const tAuth = useTranslations("auth");
  const tApp = useTranslations("app");
  const { setTheme } = useTheme();
  const [state, action] = useActionState(savePreferences, {});
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2">
      <Field id="displayName" label={tAuth("displayName")} className="sm:col-span-2">
        <Input id="displayName" name="displayName" maxLength={60} defaultValue={profile.display_name ?? ""} />
      </Field>
      <Field id="theme" label={t("theme")}>
        <Select id="theme" name="theme" defaultValue={profile.theme} onChange={(e) => setTheme(e.target.value)}>
          <option value="system">{t("themeSystem")}</option>
          <option value="light">{t("themeLight")}</option>
          <option value="dark">{t("themeDark")}</option>
        </Select>
      </Field>
      <Field id="locale" label={t("language")}>
        <Select id="locale" name="locale" defaultValue={profile.locale}>
          <option value="es">Español</option>
          <option value="en">English (beta)</option>
        </Select>
      </Field>
      <Field id="pomodoroWork" label={`${t("pomodoro")} · ${t("workMin")}`}>
        <Input id="pomodoroWork" name="pomodoroWork" type="number" min={5} max={90} defaultValue={profile.pomodoro_work_min} />
      </Field>
      <Field id="pomodoroBreak" label={`${t("pomodoro")} · ${t("breakMin")}`}>
        <Input id="pomodoroBreak" name="pomodoroBreak" type="number" min={1} max={30} defaultValue={profile.pomodoro_break_min} />
      </Field>
      <div className="flex items-start gap-3 sm:col-span-2">
        <input id="reducedMotion" name="reducedMotion" type="checkbox" defaultChecked={profile.reduced_motion} className="mt-0.5 size-5 accent-[var(--accent)]" />
        <label htmlFor="reducedMotion" className="text-sm">
          <span className="font-medium">{t("reducedMotion")}</span>
          <span className="block text-muted">{t("reducedMotionHint")}</span>
        </label>
      </div>
      <div className="flex items-center gap-4 sm:col-span-2">
        <SubmitButton>{tApp("save")}</SubmitButton>
        <Status state={state} />
      </div>
    </form>
  );
}

export function GoalsForm({ profile }: { profile: Profile }) {
  const t = useTranslations("profile");
  const tApp = useTranslations("app");
  const days = useTranslations("weekdays");
  const longDays = days.raw("long") as string[];
  const shortDays = days.raw("short") as string[];
  const [state, action] = useActionState(saveGoals, {});
  const g = profile.weekly_goals;
  return (
    <form action={action} className="flex flex-col gap-5">
      <div className="grid gap-4 sm:grid-cols-3">
        <Field id="studyHours" label={t("studyHours")}>
          <Input id="studyHours" name="studyHours" type="number" min={0} max={80} defaultValue={g.studyHours} />
        </Field>
        <Field id="activeBreaks" label={t("activeBreaks")}>
          <Input id="activeBreaks" name="activeBreaks" type="number" min={0} max={50} defaultValue={g.activeBreaks} />
        </Field>
        <Field id="sleepHours" label={t("sleepHours")}>
          <Input id="sleepHours" name="sleepHours" type="number" min={4} max={12} step={0.5} defaultValue={g.sleepHours} />
        </Field>
      </div>
      <fieldset>
        <legend className="text-sm font-medium">{t("freeTime")}</legend>
        <p className="mb-2 text-xs text-muted">{t("freeTimeHint")}</p>
        <div className="grid grid-cols-7 gap-2">
          {longDays.map((day, i) => (
            <label key={day} className="flex flex-col items-center gap-1 text-xs text-muted">
              <span aria-hidden>{shortDays[i]}</span>
              <span className="sr-only">{day}</span>
              <Input name={`free${i}`} type="number" min={0} max={960} step={15} defaultValue={profile.free_minutes[i] ?? 0} className="h-10 px-1 text-center text-sm" />
            </label>
          ))}
        </div>
      </fieldset>
      <div className="flex items-center gap-4">
        <SubmitButton>{tApp("save")}</SubmitButton>
        <Status state={state} />
      </div>
    </form>
  );
}
