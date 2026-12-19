"use client";

import { useActionState, useEffect, useRef, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Check } from "lucide-react";
import type { ActionResult } from "@/lib/actions";
import { cn } from "@/lib/cn";

type Action = (prev: ActionResult, fd: FormData) => Promise<ActionResult>;

/** Formulario con estado de envío, mensaje accesible y reseteo opcional tras éxito. */
export function ActionForm({
  action,
  children,
  className,
  resetOnSuccess = false,
  successMessage,
  onSuccess,
  showSaved = true,
}: {
  action: Action;
  children: ReactNode;
  className?: string;
  resetOnSuccess?: boolean;
  successMessage?: string;
  onSuccess?: (r: ActionResult) => void;
  showSaved?: boolean;
}) {
  const [state, formAction] = useActionState(action, {});
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok) {
      if (resetOnSuccess) ref.current?.reset();
      onSuccess?.(state);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.at]);
  return (
    <form ref={ref} action={formAction} className={className}>
      {children}
      <ActionStatus state={state} successMessage={successMessage} showSaved={showSaved} />
    </form>
  );
}

export function ActionStatus({
  state,
  successMessage,
  showSaved = true,
  className,
}: {
  state: ActionResult;
  successMessage?: string;
  showSaved?: boolean;
  className?: string;
}) {
  const t = useTranslations("errors");
  const tApp = useTranslations("app");
  if (state.error)
    return (
      <p role="alert" className={cn("text-sm text-danger", className)}>
        {t.has(state.error) ? t(state.error) : tApp("errorGeneric")}
      </p>
    );
  if (state.ok && showSaved)
    return (
      <p role="status" key={state.at} className={cn("flex items-center gap-1 text-sm text-success", className)}>
        <Check className="size-4" aria-hidden /> {successMessage ?? tApp("saved")}
      </p>
    );
  return null;
}
