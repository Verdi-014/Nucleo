"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { Card, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/field";
import { ActionStatus } from "@/components/ui/action-form";
import type { ActionResult } from "@/lib/actions";
import { cn } from "@/lib/cn";
import { addCards } from "@/features/estudios/actions";
import { AiBadge, AiGate, AiStatus } from "./ai-gate";
import { useAi } from "./use-ai";

type Summary = { summary: string; keyPoints: string[] };
type Quiz = { questions: { question: string; options: string[]; answerIndex: number; explanation: string }[] };
type Cards = { cards: { front: string; back: string }[] };

function QuizView({ quiz }: { quiz: Quiz }) {
  const t = useTranslations("ai.note");
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const score = quiz.questions.filter((q, i) => answers[i] === q.answerIndex).length;
  return (
    <div className="flex flex-col gap-4">
      {quiz.questions.map((q, i) => (
        <fieldset key={i} className="flex flex-col gap-1.5">
          <legend className="mb-1 text-sm font-medium">{i + 1}. {q.question}</legend>
          {q.options.map((o, j) => {
            const chosen = answers[i] === j, answered = answers[i] != null;
            return (
              <label key={j} className={cn("flex cursor-pointer items-start gap-2 rounded-lg border px-3 py-2 text-sm",
                answered && j === q.answerIndex ? "border-success bg-surface-2" : chosen ? "border-danger" : "border-border")}>
                <input type="radio" name={`q${i}`} disabled={answered} checked={chosen} onChange={() => setAnswers((a) => ({ ...a, [i]: j }))} className="mt-0.5" />
                {o}
              </label>
            );
          })}
          {answers[i] != null && <p className="text-xs text-muted" aria-live="polite">{answers[i] === q.answerIndex ? t("correct") : t("wrong")} {q.explanation}</p>}
        </fieldset>
      ))}
      {Object.keys(answers).length === quiz.questions.length && <p className="font-medium" role="status">{t("score", { score, total: quiz.questions.length })}</p>}
    </div>
  );
}

function CardsView({ cards, decks }: { cards: Cards["cards"]; decks: { id: string; name: string }[] }) {
  const t = useTranslations("ai.note");
  const [keep, setKeep] = useState(() => cards.map(() => true));
  const [deck, setDeck] = useState(decks[0]?.id ?? "");
  const [result, setResult] = useState<ActionResult>({});
  const [pending, start] = useTransition();
  const chosen = cards.filter((_, i) => keep[i]);
  return (
    <div className="flex flex-col gap-3">
      <ul className="flex flex-col divide-y divide-border">
        {cards.map((c, i) => (
          <li key={i} className="flex items-start gap-3 py-2 text-sm">
            <input type="checkbox" checked={keep[i]} onChange={(e) => setKeep((k) => k.map((v, j) => (j === i ? e.target.checked : v)))} aria-label={t("keepCard", { front: c.front })} className="mt-1" />
            <div className="grid flex-1 gap-1 sm:grid-cols-2 sm:gap-4"><p>{c.front}</p><p className="text-muted">{c.back}</p></div>
          </li>
        ))}
      </ul>
      {decks.length ? (
        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="ai-deck" className="text-sm">{t("deck")}</label>
          <Select id="ai-deck" value={deck} onChange={(e) => setDeck(e.target.value)} className="w-auto">
            {decks.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </Select>
          <Button size="sm" disabled={pending || !chosen.length} onClick={() => start(async () => setResult(await addCards(deck, chosen)))}>
            {t("saveCards", { count: chosen.length })}
          </Button>
        </div>
      ) : <p className="text-sm text-muted">{t("noDecks")}</p>}
      <ActionStatus state={result} successMessage={t("cardsSaved")} />
    </div>
  );
}

/** Funciones de IA sobre una nota: resumen, preguntas tipo test y flashcards. */
export function NoteAi({ noteId, pro, consent, decks }: { noteId: string; pro: boolean; consent: boolean; decks: { id: string; name: string }[] }) {
  const t = useTranslations("ai.note");
  const [mode, setMode] = useState<"summary" | "quiz" | "flashcards">("summary");
  const { state, run } = useAi<Summary | Quiz | Cards>("/api/ai/resumir");
  const go = (m: typeof mode) => { setMode(m); void run({ noteId, mode: m }); };
  const loading = state.status === "loading";
  return (
    <Card>
      <CardTitle action={<AiBadge />}>{t("title")}</CardTitle>
      <AiGate pro={pro} consent={consent}>
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="secondary" disabled={loading} onClick={() => go("summary")}>{t("summarize")}</Button>
            <Button size="sm" variant="secondary" disabled={loading} onClick={() => go("quiz")}>{t("quiz")}</Button>
            <Button size="sm" variant="secondary" disabled={loading} onClick={() => go("flashcards")}>{t("flashcards")}</Button>
          </div>
          <AiStatus state={state} />
          {state.status === "done" && mode === "summary" && "summary" in state.data && (
            <div className="flex flex-col gap-2 text-sm">
              <p className="whitespace-pre-wrap">{state.data.summary}</p>
              <ul className="list-disc pl-5">{state.data.keyPoints.map((k, i) => <li key={i}>{k}</li>)}</ul>
            </div>
          )}
          {state.status === "done" && mode === "quiz" && "questions" in state.data && <QuizView quiz={state.data} />}
          {state.status === "done" && mode === "flashcards" && "cards" in state.data && <CardsView cards={state.data.cards} decks={decks} />}
          <p className="text-xs text-muted">{t("disclaimer")}</p>
        </div>
      </AiGate>
    </Card>
  );
}
