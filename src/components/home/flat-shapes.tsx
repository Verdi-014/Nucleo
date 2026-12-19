import { AREAS, type AreaKey } from "./areas";

/** Versión sin animación: formas planas en SVG, el relleno indica el progreso. */
export function FlatShape({ shape, color, progress }: { shape: string; color: string; progress: number }) {
  const fillOpacity = 0.08 + progress * 0.55;
  const common = { stroke: color, strokeWidth: 1.5, fill: color, fillOpacity };
  return (
    <svg viewBox="0 0 64 64" className="size-16 sm:size-20" aria-hidden="true">
      {shape === "icosahedron" && <polygon points="32,6 54,19 54,45 32,58 10,45 10,19" {...common} />}
      {shape === "box" && <rect x="12" y="12" width="40" height="40" rx="3" {...common} />}
      {shape === "sphere" && <circle cx="32" cy="32" r="22" {...common} />}
      {shape === "torus" && (
        <>
          <circle cx="32" cy="32" r="22" {...common} />
          <circle cx="32" cy="32" r="9" fill="var(--bg)" stroke={color} strokeWidth={1.5} />
        </>
      )}
    </svg>
  );
}

export const areaColorsFromCss = (): Record<AreaKey, string> => {
  const css = getComputedStyle(document.documentElement);
  return Object.fromEntries(AREAS.map((a) => [a.key, css.getPropertyValue(a.cssVar).trim() || "#2f5bd3"])) as Record<AreaKey, string>;
};
