"use client";

import { useOptimistic, useTransition } from "react";
import { useTranslations } from "next-intl";
import { Flame, Archive } from "lucide-react";
import { ActionForm } from "@/components/ui/action-form";
import { Input } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { cn } from "@/lib/cn";
import { archiveHabit, createHabit, toggleHabit } from "../actions";

type Habit = { id: string; name: string; streak: number; week: { date: string; done: boolean }[] };

const dayLabel = (iso: string) => new Intl.DateTimeFormat("es-ES", { weekday: "narrow", timeZone: "UTC" }).format(new Date(`${iso}T12:00:00Z`));
const longLabel = (iso: string) => new Intl.DateTimeFormat("es-ES", { weekday: "long", day: "numeric", timeZone: "UTC" }).format(new Date(`${iso}T12:00:00Z`));

function HabitRow({ habit }: { habit: Habit }) {
  const t = useTranslations("wellness.habits");
  const [week, setWeek] = useOptimistic(habit.week, (w, p: { date: string; done: boolean }) => w.map((d) => (d.date === p.date ? p : d)));
  const [, start] = useTransition();
  return (
    <li className="flex flex-wrap items-center gap-3 py-3">
      <div className="min-w-32 flex-1">
        <p className="text-[15px]">{habit.name}</p>
        <p className="flex items-center gap-1 text-xs text-muted">
          <Flame className="size-3.5 text-warning" aria-hidden />{t("streak", { days: habit.streak })}
        </p>
      </div>
      <div className="flex gap-1" role="group" aria-label={t("weekOf", { name: habit.name })}>
        {week.map((d, i) => (
          <label key={d.date} className="flex flex-col items-center gap-0.5 text-[10px] text-muted">
            {dayLabel(d.date)}
            <input
              type="checkbox"
              checked={d.done}
              onChange={(e) => {
                const done = e.target.checked;
                start(async () => { setWeek({ date: d.date, done }); await toggleHabit(habit.id, d.date, done); });
              }}
              aria-label={t("doneOn", { name: habit.name, day: longLabel(d.date) })}
              className={cn("size-6 cursor-pointer appearance-none rounded-full border border-border-strong checked:border-accent checked:bg-accent", i === week.length - 1 && "ring-2 ring-accent-soft")}
            />
          </label>
        ))}
      </div>
      <form action={archiveHabit}>
        <input type="hidden" name="id" value={habit.id} />
        <button type="submit" className="rounded p-1.5 text-muted hover:text-fg" aria-label={t("archive", { name: habit.name })}>
          <Archive className="size-4" strokeWidth={1.75} aria-hidden />
        </button>
      </form>
    </li>
  );
}

export function Habits({ habits }: { habits: Habit[] }) {
  const t = useTranslations("wellness.habits");
  return (
    <div className="flex flex-col gap-3">
      {habits.length ? (
        <ul className="-my-3 divide-y divide-border">{habits.map((h) => <HabitRow key={h.id} habit={h} />)}</ul>
      ) : <p className="text-sm text-muted">{t("empty")}</p>}
      <p className="text-xs text-muted">{t("kind")}</p>
      <ActionForm action={createHabit} resetOnSuccess showSaved={false} className="flex gap-2">
        <label htmlFor="habit-name" className="sr-only">{t("new")}</label>
        <Input id="habit-name" name="name" required maxLength={60} placeholder={t("placeholder")} />
        <SubmitButton variant="secondary">{t("add")}</SubmitButton>
      </ActionForm>
    </div>
  );
}
