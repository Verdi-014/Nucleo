"use client";

import { useEffect } from "react";
import { useTheme } from "next-themes";

/** Aplica el tema guardado en el perfil (fuente de verdad: base de datos). */
export function ThemeSync({ theme }: { theme: "system" | "light" | "dark" }) {
  const { theme: current, setTheme } = useTheme();
  useEffect(() => {
    if (current !== theme) setTheme(theme);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [theme]);
  return null;
}
