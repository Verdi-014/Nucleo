"use client";

import { useOptimistic, useTransition } from "react";
import { toggleStudyBlock } from "../actions";

export function BlockCheck({ id, done, label }: { id: string; done: boolean; label: string }) {
  const [optimistic, set] = useOptimistic(done);
  const [, start] = useTransition();
  return (
    <input
      type="checkbox"
      className="size-4 accent-[var(--color-accent)]"
      checked={optimistic}
      aria-label={label}
      onChange={(e) => {
        const v = e.target.checked;
        start(async () => { set(v); await toggleStudyBlock(id, v); });
      }}
    />
  );
}
