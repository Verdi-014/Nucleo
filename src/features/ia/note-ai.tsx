"use client";

// Se completa en la fase 6 (IA). De momento, aviso del plan Pro.
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Sparkles } from "lucide-react";

export function NoteAi({ pro }: { noteId: string; pro: boolean; decks: { id: string; name: string }[] }) {
  const t = useTranslations("ai");
  if (pro) return null;
  return (
    <p className="flex items-center gap-2 text-sm text-muted">
      <Sparkles className="size-4 text-accent" aria-hidden />
      {t("proOnly")} <Link href="/perfil/suscripcion" className="text-accent underline">{t("seePro")}</Link>
    </p>
  );
}
