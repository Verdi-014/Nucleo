"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Pause, Play, SkipForward } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { ROUTINES, routineMinutes, type RoutineKey } from "../constants";
import { logWellnessSession } from "../actions";

/** Pausa activa guiada: pasos con temporizador, pausa y saltar. */
export function ActiveBreak() {
  const t = useTranslations("wellness.breaks");
  const [routine, setRoutine] = useState<RoutineKey | null>(null);
  const [run, setRun] = useState({ step: 0, left: 0, done: false });
  const [paused, setPaused] = useState(false);
  const logged = useRef(false);
  const steps = routine ? ROUTINES[routine] : [];
  const { step, left, done } = run;

  // Un único reloj: resta un segundo y pasa al siguiente paso al llegar a 0.
  useEffect(() => {
    if (!routine || paused || done) return;
    const list = ROUTINES[routine];
    const id = setInterval(() => {
      setRun((r) => {
        if (r.left > 1) return { ...r, left: r.left - 1 };
        if (r.step + 1 < list.length) return { step: r.step + 1, left: list[r.step + 1].sec, done: false };
        return { ...r, left: 0, done: true };
      });
    }, 1000);
    return () => clearInterval(id);
  }, [routine, paused, done]);

  useEffect(() => {
    if (done && routine && !logged.current) {
      logged.current = true;
      void logWellnessSession("active_break", routineMinutes(routine));
    }
  }, [done, routine]);

  const skip = () =>
    setRun((r) => (r.step + 1 < steps.length ? { step: r.step + 1, left: steps[r.step + 1].sec, done: false } : { ...r, left: 0, done: true }));

  const begin = (k: RoutineKey) => {
    logged.current = false;
    setRoutine(k);
    setRun({ step: 0, left: ROUTINES[k][0].sec, done: false });
    setPaused(false);
  };

  if (!routine)
    return (
      <ul className="grid gap-3 sm:grid-cols-3">
        {(Object.keys(ROUTINES) as RoutineKey[]).map((k) => (
          <li key={k}>
            <button type="button" onClick={() => begin(k)} className="flex h-full w-full flex-col gap-1 rounded-[var(--radius-card)] border border-border bg-surface p-4 text-left hover:border-accent">
              <span className="font-medium">{t(`routine.${k}.name`)}</span>
              <span className="text-sm text-muted">{t(`routine.${k}.desc`)}</span>
              <span className="mt-2 text-xs text-accent">{t("minutes", { minutes: routineMinutes(k) })}</span>
            </button>
          </li>
        ))}
      </ul>
    );

  const current = steps[step];
  return (
    <div className="flex flex-col gap-5">
      <ol className="flex gap-1" aria-label={t("steps")}>
        {steps.map((s, i) => (
          <li key={s.key + i} className={cn("h-1.5 flex-1 rounded-full", i < step || done ? "bg-accent" : i === step ? "bg-accent/50" : "bg-surface-2")}>
            <span className="sr-only">{t(`step.${s.key}.name`)}</span>
          </li>
        ))}
      </ol>
      {done ? (
        <div className="flex flex-col items-center gap-3 py-6 text-center" role="status">
          <p className="text-lg font-semibold">{t("done")}</p>
          <p className="text-sm text-muted">{t("doneHint")}</p>
          <Button variant="secondary" onClick={() => setRoutine(null)}>{t("back")}</Button>
        </div>
      ) : (
        <>
          <div className="flex flex-col items-center gap-2 py-4 text-center" aria-live="polite">
            <p className="text-xs uppercase tracking-wide text-muted">{t("stepOf", { current: step + 1, total: steps.length })}</p>
            <p className="text-2xl font-semibold">{t(`step.${current.key}.name`)}</p>
            <p className="max-w-md text-sm text-muted">{t(`step.${current.key}.how`)}</p>
          </div>
          <p className="text-center text-5xl font-semibold tabular-nums" aria-label={t("secondsLeft", { seconds: left })}>{left}</p>
          <div className="flex justify-center gap-2">
            <Button variant="secondary" onClick={() => setPaused((p) => !p)}>
              {paused ? <Play className="size-4" aria-hidden /> : <Pause className="size-4" aria-hidden />}
              {paused ? t("resume") : t("pause")}
            </Button>
            <Button variant="ghost" onClick={skip}>
              <SkipForward className="size-4" aria-hidden /> {t("skip")}
            </Button>
            <Button variant="ghost" onClick={() => setRoutine(null)}>{t("cancel")}</Button>
          </div>
        </>
      )}
      <p className="text-center text-xs text-muted">{t("safety")}</p>
    </div>
  );
}
