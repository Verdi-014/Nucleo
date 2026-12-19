"use client";

import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { Button, buttonClass } from "@/components/ui/button";
import type { Grade } from "@/lib/domain/sm2";
import { reviewCardAction } from "../actions";

type Card = { id: string; front: string; back: string };
const GRADES: Grade[] = ["again", "hard", "good", "easy"];

/** Sesión de repaso: espacio para mostrar la respuesta, 1–4 para puntuar. */
export function Review({ cards: initial, deckId }: { cards: Card[]; deckId: string }) {
  const t = useTranslations("study.cards");
  // Cola fija durante la sesión: la revalidación del servidor no debe alterarla.
  const [cards] = useState(initial);
  const [index, setIndex] = useState(0);
  const [shown, setShown] = useState(false);
  const [pending, start] = useTransition();
  const [counts, setCounts] = useState<Record<Grade, number>>({ again: 0, hard: 0, good: 0, easy: 0 });
  const card = cards[index];

  const grade = (g: Grade) => {
    if (!card || pending) return;
    start(async () => {
      await reviewCardAction(card.id, g);
      setCounts((c) => ({ ...c, [g]: c[g] + 1 }));
      setShown(false);
      setIndex((i) => i + 1);
    });
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === "INPUT") return;
      if (e.key === " " && !shown) { e.preventDefault(); setShown(true); }
      if (shown && ["1", "2", "3", "4"].includes(e.key)) grade(GRADES[Number(e.key) - 1]);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (!card)
    return (
      <div className="flex flex-col items-center gap-4 py-8 text-center" role="status">
        <p className="text-lg font-semibold">{t("sessionDone")}</p>
        <p className="text-sm text-muted">{t("sessionSummary", { total: index, again: counts.again, good: counts.good + counts.easy })}</p>
        <Link href={`/estudios/flashcards/${deckId}`} className={buttonClass("secondary")}>{t("backToDeck")}</Link>
      </div>
    );

  return (
    <div className="flex flex-col gap-5">
      <p className="text-sm text-muted" aria-live="polite">{t("progress", { current: index + 1, total: cards.length })}</p>
      <div className="flex min-h-56 flex-col justify-center gap-4 rounded-[var(--radius-card)] border border-border bg-surface p-6 text-center">
        <p className="whitespace-pre-wrap text-xl">{card.front}</p>
        {shown && (
          <>
            <hr className="border-border" />
            <p className="whitespace-pre-wrap text-lg text-accent" aria-live="polite">{card.back}</p>
          </>
        )}
      </div>
      {!shown ? (
        <Button onClick={() => setShown(true)} className="self-center">{t("show")}</Button>
      ) : (
        <div className="grid grid-cols-4 gap-2" role="group" aria-label={t("howWell")}>
          {GRADES.map((g, i) => (
            <Button key={g} variant={g === "again" ? "danger" : g === "good" ? "primary" : "secondary"} onClick={() => grade(g)} disabled={pending}>
              {t(`grades.${g}`)} <span className="hidden text-xs opacity-70 sm:inline">({i + 1})</span>
            </Button>
          ))}
        </div>
      )}
      <p className="text-center text-xs text-muted">{t("shortcuts")}</p>
    </div>
  );
}
