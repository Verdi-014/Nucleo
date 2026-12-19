/** Barras horizontales simples y accesibles (sin librería). */
export function HBars({
  items,
  format,
  label,
}: {
  items: { label: string; value: number; color?: string }[];
  format: (v: number) => string;
  label: string;
}) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <table className="w-full text-sm" aria-label={label}>
      <tbody>
        {items.map((it) => (
          <tr key={it.label}>
            <th scope="row" className="w-32 py-1.5 pr-3 text-left font-normal">
              <span className="block truncate">{it.label}</span>
            </th>
            <td className="py-1.5">
              <div className="h-2.5 w-full rounded-full bg-surface-2">
                <div className="h-2.5 rounded-full" style={{ width: `${(it.value / max) * 100}%`, background: it.color ?? "var(--accent)" }} />
              </div>
            </td>
            <td className="w-16 py-1.5 pl-3 text-right tabular-nums text-muted">{format(it.value)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Columnas verticales por día (gráfica semanal). */
export function WeekColumns({
  days,
  label,
  format,
  goal,
  color = "var(--accent)",
}: {
  days: { label: string; value: number | null; long: string }[];
  label: string;
  format: (v: number) => string;
  goal?: number;
  color?: string;
}) {
  const max = Math.max(goal ?? 0, 1, ...days.map((d) => d.value ?? 0));
  return (
    <figure aria-label={label}>
      <div className="relative flex h-32 items-end gap-2">
        {goal != null && (
          <div className="pointer-events-none absolute inset-x-0 border-t border-dashed border-border-strong" style={{ bottom: `${(goal / max) * 100}%` }} aria-hidden />
        )}
        {days.map((d) => (
          <div key={d.long} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
            <span className="text-[10px] tabular-nums text-muted">{d.value != null ? format(d.value) : ""}</span>
            <div className="w-full max-w-8 rounded-t-md" style={{ height: `${((d.value ?? 0) / max) * 100}%`, minHeight: d.value ? 2 : 0, background: color }} />
          </div>
        ))}
      </div>
      <div className="mt-1 flex gap-2">
        {days.map((d) => <span key={d.long} className="flex-1 text-center text-[11px] text-muted" aria-hidden>{d.label}</span>)}
      </div>
      <table className="sr-only">
        <caption>{label}</caption>
        <tbody>{days.map((d) => <tr key={d.long}><th scope="row">{d.long}</th><td>{d.value != null ? format(d.value) : "—"}</td></tr>)}</tbody>
      </table>
    </figure>
  );
}
