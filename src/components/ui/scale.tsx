"use client";

import { cn } from "@/lib/cn";

/** Selector 1–5 accesible (grupo de radios con aspecto de botones). */
export function Scale({
  name,
  legend,
  defaultValue,
  lowLabel,
  highLabel,
}: {
  name: string;
  legend: string;
  defaultValue?: number | null;
  lowLabel: string;
  highLabel: string;
}) {
  return (
    <fieldset className="flex flex-col gap-1.5">
      <legend className="mb-1.5 text-sm font-medium">{legend}</legend>
      <div className="grid grid-cols-5 gap-1.5">
        {[1, 2, 3, 4, 5].map((v) => (
          <label key={v} className="relative">
            <input
              type="radio"
              name={name}
              value={v}
              defaultChecked={defaultValue === v}
              className="peer sr-only"
            />
            <span
              className={cn(
                "flex h-10 cursor-pointer items-center justify-center rounded-lg border border-border-strong text-sm tabular-nums transition-colors",
                "hover:bg-surface-2 peer-checked:border-accent peer-checked:bg-accent peer-checked:text-accent-fg",
                "peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent",
              )}
            >
              {v}
            </span>
          </label>
        ))}
      </div>
      <div className="flex justify-between text-[11px] text-muted">
        <span>{lowLabel}</span>
        <span>{highLabel}</span>
      </div>
    </fieldset>
  );
}
