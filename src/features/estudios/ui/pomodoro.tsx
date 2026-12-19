"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Pause, Play, RotateCcw, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/field";
import { cn } from "@/lib/cn";
import { logPomodoro } from "../actions";

type Phase = "work" | "break";
type Status = "idle" | "running" | "paused";

export function PomodoroTimer({
  subjects,
  defaultWork,
  defaultBreak,
}: {
  subjects: { id: string; name: string; color: string }[];
  defaultWork: number;
  defaultBreak: number;
}) {
  const t = useTranslations("study.pomodoro");
  const [workMin, setWorkMin] = useState(defaultWork);
  const [breakMin, setBreakMin] = useState(defaultBreak);
  const [subjectId, setSubjectId] = useState<string>(subjects[0]?.id ?? "");
  const [phase, setPhase] = useState<Phase>("work");
  const [status, setStatus] = useState<Status>("idle");
  const [remaining, setRemaining] = useState(defaultWork * 60_000);
  const [announce, setAnnounce] = useState("");
  const [completed, setCompleted] = useState(0);
  const endAt = useRef<number | null>(null);
  const workStartedRemaining = useRef(defaultWork * 60_000);

  const total = (phase === "work" ? workMin : breakMin) * 60_000;

  const finishPhase = useCallback(async () => {
    endAt.current = null;
    if (phase === "work") {
      await logPomodoro(subjectId || null, workMin);
      setCompleted((c) => c + 1);
      setPhase("break");
      setRemaining(breakMin * 60_000);
      setAnnounce(t("workDone"));
      endAt.current = Date.now() + breakMin * 60_000;
      setStatus("running");
    } else {
      setPhase("work");
      setRemaining(workMin * 60_000);
      setStatus("idle");
      setAnnounce(t("breakDone"));
    }
  }, [phase, subjectId, workMin, breakMin, t]);

  useEffect(() => {
    if (status !== "running") return;
    const id = setInterval(() => {
      if (!endAt.current) return;
      const left = endAt.current - Date.now();
      if (left <= 0) {
        clearInterval(id);
        setRemaining(0);
        void finishPhase();
      } else setRemaining(left);
    }, 250);
    return () => clearInterval(id);
  }, [status, finishPhase]);

  const mm = String(Math.floor(remaining / 60_000)).padStart(2, "0");
  const ss = String(Math.floor((remaining % 60_000) / 1000)).padStart(2, "0");

  useEffect(() => {
    document.title = status === "idle" ? "Pomodoro · Núcleo" : `${mm}:${ss} · ${phase === "work" ? t("work") : t("break")}`;
    return () => {
      document.title = "Núcleo";
    };
  }, [mm, ss, status, phase, t]);

  const start = () => {
    if (status === "idle") {
      setRemaining(total);
      workStartedRemaining.current = total;
      endAt.current = Date.now() + total;
    } else endAt.current = Date.now() + remaining;
    setStatus("running");
  };
  const pause = () => {
    endAt.current = null;
    setStatus("paused");
  };
  const reset = () => {
    endAt.current = null;
    setStatus("idle");
    setPhase("work");
    setRemaining(workMin * 60_000);
  };
  /** Terminar antes y registrar lo estudiado (si es al menos 1 minuto). */
  const stopAndLog = async () => {
    const studied = Math.floor((workMin * 60_000 - remaining) / 60_000);
    reset();
    if (phase === "work" && studied >= 1) {
      await logPomodoro(subjectId || null, studied);
      setAnnounce(t("logged", { minutes: studied }));
    }
  };

  const progress = 1 - remaining / total;
  const R = 88;
  const C = 2 * Math.PI * R;

  return (
    <div className="flex flex-col items-center gap-6">
      <div className="grid w-full gap-3 sm:grid-cols-3">
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          {t("subject")}
          <Select value={subjectId} onChange={(e) => setSubjectId(e.target.value)} disabled={status !== "idle"}>
            <option value="">{t("noSubject")}</option>
            {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </Select>
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          {t("workMin")}
          <Input type="number" min={5} max={90} value={workMin} disabled={status !== "idle"}
            onChange={(e) => { const v = Math.max(5, Math.min(90, Number(e.target.value) || 25)); setWorkMin(v); if (phase === "work") setRemaining(v * 60_000); }} />
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          {t("breakMin")}
          <Input type="number" min={1} max={30} value={breakMin} disabled={status !== "idle"}
            onChange={(e) => setBreakMin(Math.max(1, Math.min(30, Number(e.target.value) || 5)))} />
        </label>
      </div>

      <div className="relative size-56">
        <svg viewBox="0 0 200 200" className="size-full -rotate-90" aria-hidden="true">
          <circle cx="100" cy="100" r={R} fill="none" stroke="var(--border)" strokeWidth="6" />
          <circle cx="100" cy="100" r={R} fill="none" stroke={phase === "work" ? "var(--accent)" : "var(--area-bienestar)"} strokeWidth="6"
            strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - progress)} className="transition-[stroke-dashoffset] duration-300" />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <p className={cn("text-xs uppercase tracking-wider", phase === "work" ? "text-accent" : "text-bienestar")}>{phase === "work" ? t("work") : t("break")}</p>
          <p className="text-5xl font-semibold tabular-nums" role="timer" aria-label={t("remaining", { mm, ss })}>{mm}:{ss}</p>
          <p className="text-xs text-muted">{t("completedToday", { count: completed })}</p>
        </div>
      </div>

      <div className="flex flex-wrap justify-center gap-2">
        {status === "running" ? (
          <Button onClick={pause}><Pause className="size-4" aria-hidden /> {t("pause")}</Button>
        ) : (
          <Button onClick={start}><Play className="size-4" aria-hidden /> {status === "paused" ? t("resume") : t("start")}</Button>
        )}
        {status !== "idle" && phase === "work" && (
          <Button variant="secondary" onClick={stopAndLog}><Square className="size-4" aria-hidden /> {t("stopAndLog")}</Button>
        )}
        <Button variant="ghost" onClick={reset} aria-label={t("reset")}><RotateCcw className="size-4" aria-hidden /></Button>
      </div>
      <p className="sr-only" aria-live="assertive">{announce}</p>
      {announce && <p className="text-sm text-muted" aria-hidden>{announce}</p>}
    </div>
  );
}
