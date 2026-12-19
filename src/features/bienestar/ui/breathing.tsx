"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { BREATH_PATTERN } from "../constants";
import { logWellnessSession } from "../actions";
import { useReducedMotion } from "./use-reduced-motion";

const CYCLE = BREATH_PATTERN.inhale + BREATH_PATTERN.hold + BREATH_PATTERN.exhale;

function phaseAt(sec: number) {
  const s = sec % CYCLE;
  if (s < BREATH_PATTERN.inhale) return { key: "inhale" as const, left: BREATH_PATTERN.inhale - s, len: BREATH_PATTERN.inhale };
  if (s < BREATH_PATTERN.inhale + BREATH_PATTERN.hold) return { key: "hold" as const, left: BREATH_PATTERN.inhale + BREATH_PATTERN.hold - s, len: BREATH_PATTERN.hold };
  return { key: "exhale" as const, left: CYCLE - s, len: BREATH_PATTERN.exhale };
}

/** Respiración guiada 4-2-6 (inspira, mantén, espira) durante 1–5 minutos. */
export function Breathing() {
  const t = useTranslations("wellness.breathing");
  const reduced = useReducedMotion();
  const [minutes, setMinutes] = useState(2);
  const [state, setState] = useState<"idle" | "running" | "done">("idle");
  const [elapsed, setElapsed] = useState(0);
  const startedAt = useRef(0);
  const total = minutes * 60;

  useEffect(() => {
    if (state !== "running") return;
    const id = setInterval(() => {
      const e = Math.floor((Date.now() - startedAt.current) / 1000);
      if (e >= total) {
        setElapsed(total);
        setState("done");
        void logWellnessSession("breathing", minutes);
      } else setElapsed(e);
    }, 250);
    return () => clearInterval(id);
  }, [state, total, minutes]);

  const start = () => {
    startedAt.current = Date.now();
    setElapsed(0);
    setState("running");
  };
  const phase = phaseAt(elapsed);
  const expanded = state === "running" && phase.key !== "exhale";

  return (
    <div className="flex flex-col items-center gap-6 py-2">
      {state === "idle" && (
        <fieldset className="flex flex-col items-center gap-2">
          <legend className="mb-2 text-center text-sm font-medium">{t("duration")}</legend>
          <div className="flex gap-1.5">
            {[1, 2, 3, 4, 5].map((m) => (
              <label key={m} className="cursor-pointer">
                <input type="radio" name="breath-min" value={m} checked={minutes === m} onChange={() => setMinutes(m)} className="peer sr-only" />
                <span className="flex h-10 w-14 items-center justify-center rounded-lg border border-border-strong text-sm peer-checked:border-accent peer-checked:bg-accent peer-checked:text-accent-fg peer-focus-visible:outline-2 peer-focus-visible:outline-accent">{m} min</span>
              </label>
            ))}
          </div>
        </fieldset>
      )}

      <div className="relative flex size-60 items-center justify-center" aria-hidden={state !== "running"}>
        {!reduced && (
          <div
            className="absolute inset-0 rounded-full bg-accent-soft"
            style={{
              transform: `scale(${expanded ? 1 : 0.55})`,
              transition: `transform ${phase.key === "hold" ? 0 : phase.len}s ease-in-out`,
            }}
          />
        )}
        <div className="relative flex flex-col items-center gap-1 text-center">
          {state === "running" ? (
            <>
              <p className="text-2xl font-semibold" aria-live="polite">{t(`phase.${phase.key}`)}</p>
              <p className="text-sm tabular-nums text-muted">{phase.left}</p>
            </>
          ) : state === "done" ? (
            <p className="text-lg font-semibold" role="status">{t("done")}</p>
          ) : (
            <p className="max-w-44 text-sm text-muted">{t("pattern")}</p>
          )}
        </div>
      </div>

      {state === "running" && (
        <div className="w-full max-w-xs">
          <div className="h-1.5 rounded-full bg-surface-2" role="progressbar" aria-label={t("progress")} aria-valuemin={0} aria-valuemax={total} aria-valuenow={elapsed}>
            <div className={cn("h-full rounded-full bg-accent")} style={{ width: `${(elapsed / total) * 100}%` }} />
          </div>
          <p className="mt-1 text-center text-xs tabular-nums text-muted">{t("left", { minutes: Math.floor((total - elapsed) / 60), seconds: String((total - elapsed) % 60).padStart(2, "0") })}</p>
        </div>
      )}

      {state === "running" ? (
        <Button variant="secondary" onClick={() => setState("idle")}>{t("stop")}</Button>
      ) : (
        <Button onClick={start}>{state === "done" ? t("again") : t("start")}</Button>
      )}
    </div>
  );
}
