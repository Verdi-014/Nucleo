"use client";

import Link from "next/link";
import { useState, useTransition, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { setAiConsent } from "@/features/perfil/actions";
import type { AiState } from "./use-ai";

/** Muestra el contenido de IA solo con plan Pro y consentimiento; si no, explica cómo activarlo. */
export function AiGate({ pro, consent, children }: { pro: boolean; consent: boolean; children: ReactNode }) {
  const t = useTranslations("ai");
  const [given, setGiven] = useState(consent);
  const [pending, start] = useTransition();
  if (!pro)
    return (
      <p className="flex flex-wrap items-center gap-2 text-sm text-muted">
        <Sparkles className="size-4 text-accent" aria-hidden />
        {t("proOnly")} <Link href="/perfil/suscripcion" className="text-accent underline">{t("seePro")}</Link>
      </p>
    );
  if (!given)
    return (
      <div className="flex flex-col items-start gap-2 text-sm">
        <p className="text-muted">{t("consentNeeded")} <Link href="/legal/privacidad#ia" className="text-accent underline">{t("privacy")}</Link></p>
        <Button size="sm" variant="secondary" disabled={pending} onClick={() => start(async () => { const r = await setAiConsent(true); if (r.ok) setGiven(true); })}>
          {t("consentButton")}
        </Button>
      </div>
    );
  return <>{children}</>;
}

export function AiStatus({ state }: { state: AiState<unknown> }) {
  const t = useTranslations("ai");
  if (state.status === "loading") return <p className="text-sm text-muted" role="status">{t("loading")}</p>;
  if (state.status === "error")
    return <p className="text-sm text-danger" role="alert">{t.has(`errors.${state.code}`) ? t(`errors.${state.code}`) : t("errors.ai_failed")}</p>;
  return null;
}

export function AiBadge() {
  const t = useTranslations("ai");
  return <span className="inline-flex items-center gap-1 rounded bg-accent-soft px-1.5 py-0.5 text-xs text-accent"><Sparkles className="size-3" aria-hidden />{t("badge")}</span>;
}
