"use client";

import { useOptimistic, useTransition } from "react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/cn";
import { toggleTask } from "@/features/organizacion/task-actions";

/** Casilla de tarea con actualización optimista. */
export function TaskCheck({ id, title, done, className }: { id: string; title: string; done: boolean; className?: string }) {
  const t = useTranslations("tasks");
  const [optimistic, setOptimistic] = useOptimistic(done);
  const [, start] = useTransition();
  return (
    <input
      type="checkbox"
      checked={optimistic}
      onChange={(e) => {
        const next = e.target.checked;
        start(async () => {
          setOptimistic(next);
          await toggleTask(id, next);
        });
      }}
      aria-label={t(optimistic ? "markUndone" : "markDone", { title })}
      className={cn("size-5 shrink-0 cursor-pointer rounded accent-[var(--accent)]", className)}
    />
  );
}
