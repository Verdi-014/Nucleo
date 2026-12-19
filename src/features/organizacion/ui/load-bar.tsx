import { cn } from "@/lib/cn";

/** Barra de carga: minutos previstos frente a tiempo libre (accesible como meter). */
export function LoadBar({ planned, free, label, className }: { planned: number; free: number; label: string; className?: string }) {
  const ratio = free > 0 ? planned / free : planned > 0 ? 2 : 0;
  return (
    <div
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={Math.max(free, planned)}
      aria-valuenow={planned}
      aria-valuetext={`${planned} / ${free} min`}
      className={cn("h-2 overflow-hidden rounded-full bg-surface-2", className)}
    >
      <div
        className={cn("h-full rounded-full", ratio > 1 ? "bg-danger" : ratio > 0.85 ? "bg-warning" : "bg-accent")}
        style={{ width: `${Math.min(100, ratio * 100)}%` }}
      />
    </div>
  );
}

export const hm = (min: number) => {
  const h = Math.floor(min / 60), m = Math.round(min % 60);
  return h ? (m ? `${h} h ${m} min` : `${h} h`) : `${m} min`;
};
