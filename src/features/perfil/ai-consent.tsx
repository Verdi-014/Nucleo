"use client";

import Link from "next/link";
import { useOptimistic, useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { setAiConsent } from "./actions";

/** Activa o retira el consentimiento para enviar contenido a la IA. */
export function AiConsentToggle({ consent }: { consent: boolean }) {
  const t = useTranslations("ai.consent");
  const [saved, setSaved] = useState(consent);
  const [on, setOptimistic] = useOptimistic(saved);
  const [, start] = useTransition();
  return (
    <div className="flex flex-col gap-2 text-sm">
      <label className="flex items-start gap-3">
        <input type="checkbox" className="mt-1 size-4" checked={on}
          onChange={(e) => { const v = e.target.checked; start(async () => { setOptimistic(v); const r = await setAiConsent(v); if (r.ok) setSaved(v); }); }} />
        <span>{t("label")}</span>
      </label>
      <p className="text-xs text-muted">{t("detail")} <Link href="/legal/privacidad#ia" className="text-accent underline">{t("privacy")}</Link></p>
    </div>
  );
}
