"use client";

import { useCallback, useState } from "react";

export type AiState<T> = { status: "idle" } | { status: "loading" } | { status: "error"; code: string } | { status: "done"; data: T };

/** Llama a una ruta /api/ai/* y gestiona carga y errores (códigos traducidos en ai.errors.*). */
export function useAi<T>(path: string) {
  const [state, setState] = useState<AiState<T>>({ status: "idle" });
  const run = useCallback(async (body: unknown) => {
    setState({ status: "loading" });
    try {
      const res = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) setState({ status: "error", code: typeof json.error === "string" ? json.error : "ai_failed" });
      else setState({ status: "done", data: json as T });
    } catch {
      setState({ status: "error", code: "network" });
    }
  }, [path]);
  const reset = useCallback(() => setState({ status: "idle" }), []);
  return { state, run, reset };
}
