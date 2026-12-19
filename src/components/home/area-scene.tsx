"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import { useTheme } from "next-themes";
import { Box, Square } from "lucide-react";
import { cn } from "@/lib/cn";
import { AREAS, type AreaKey } from "./areas";
import { FlatShape, areaColorsFromCss } from "./flat-shapes";

// Three.js solo se descarga en Inicio y solo si se usa el modo 3D.
const Scene3D = dynamic(() => import("./scene-3d"), { ssr: false, loading: () => null });

type Mode = "3d" | "flat";
const STORAGE_KEY = "nucleo:scene";

function supportsWebGL() {
  try {
    const c = document.createElement("canvas");
    return Boolean(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function isLowEnd() {
  const nav = navigator as Navigator & { deviceMemory?: number };
  return (nav.hardwareConcurrency ?? 8) <= 4 || (nav.deviceMemory ?? 8) <= 4;
}

const subscribe = () => () => {};
const useMounted = () => useSyncExternalStore(subscribe, () => true, () => false);

export function AreaScene({ progress, reducedMotion }: { progress: Record<AreaKey, number>; reducedMotion: boolean }) {
  const t = useTranslations("home");
  const tNav = useTranslations("nav");
  const mounted = useMounted();
  const { resolvedTheme } = useTheme();
  const [mode, setMode] = useState<Mode>("flat");
  const [animate, setAnimate] = useState(false);
  const [focused, setFocused] = useState<number | null>(null);
  const [colors, setColors] = useState<Record<AreaKey, string> | null>(null);

  // Decide el modo en el cliente: preferencia guardada > perfil > capacidades del dispositivo.
  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY) as Mode | null;
    const reduced = reducedMotion || prefersReducedMotion();
    const canDo3D = supportsWebGL();
    const auto: Mode = !canDo3D || reduced || isLowEnd() ? "flat" : "3d";
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMode(canDo3D && saved ? saved : auto);
    setAnimate(!reduced);
  }, [reducedMotion]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setColors(areaColorsFromCss());
  }, [resolvedTheme]);

  const toggle = () => {
    const next: Mode = mode === "3d" ? "flat" : "3d";
    localStorage.setItem(STORAGE_KEY, next);
    setMode(next);
  };

  const pct = (k: AreaKey) => Math.round(progress[k] * 100);
  const show3D = mounted && mode === "3d" && colors;

  return (
    <section aria-labelledby="areas-title" className="relative">
      <div className="mb-3 flex items-center justify-between">
        <h2 id="areas-title" className="text-sm font-medium text-muted">{t("weekProgress")}</h2>
        {mounted && (
          <button
            type="button"
            onClick={toggle}
            className="flex items-center gap-1.5 rounded-md px-2 py-1 text-xs text-muted hover:bg-surface-2 hover:text-fg"
            aria-pressed={mode === "flat"}
          >
            {mode === "3d" ? <Square className="size-3.5" aria-hidden /> : <Box className="size-3.5" aria-hidden />}
            {mode === "3d" ? t("showFlat") : t("show3d")}
          </button>
        )}
      </div>

      <div className="relative aspect-square w-full overflow-hidden rounded-[var(--radius-card)] border border-border bg-surface sm:aspect-[4/3]">
        {show3D && (
          <div className="absolute inset-0">
            <Scene3D progress={progress} colors={colors} focused={focused} animate={animate} />
          </div>
        )}
        {/* Capa accesible: enlaces por cuadrante (teclado y lector de pantalla). En 3D no captura el ratón. */}
        <ul className={cn("absolute inset-0 grid grid-cols-2 grid-rows-2", show3D && "pointer-events-none")}>
          {AREAS.map((a, i) => (
            <li key={a.key} className="flex">
              <Link
                href={a.href}
                onFocus={() => setFocused(i)}
                onBlur={() => setFocused(null)}
                aria-label={t("areaLink", { area: tNav(a.key), percent: pct(a.key) })}
                className={cn(
                  "flex flex-1 flex-col items-center justify-end gap-2 rounded-[var(--radius-card)] p-3 focus-visible:outline-offset-[-4px]",
                  show3D ? "pointer-events-none" : "justify-center hover:bg-surface-2",
                )}
              >
                {!show3D && <FlatShape shape={a.shape} color={`var(${a.cssVar})`} progress={progress[a.key]} />}
                <span className="flex items-baseline gap-1.5 text-sm">
                  <span className="font-medium">{tNav(a.key)}</span>
                  <span className="text-xs text-muted tabular-nums">{pct(a.key)}%</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
