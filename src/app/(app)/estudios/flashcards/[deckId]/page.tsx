import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Trash2 } from "lucide-react";
import { Card, CardTitle } from "@/components/ui/card";
import { buttonClass } from "@/components/ui/button";
import { SubmitButton } from "@/components/ui/submit-button";
import { requireReadyUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { CardForm } from "@/features/estudios/ui/flashcard-forms";
import { deleteCard, deleteDeck } from "@/features/estudios/actions";
import { userToday } from "@/lib/today";

export default async function DeckPage({ params }: PageProps<"/estudios/flashcards/[deckId]">) {
  const { deckId } = await params;
  if (!/^[0-9a-f-]{36}$/.test(deckId)) notFound();
  const { profile } = await requireReadyUser();
  const supabase = await createClient();
  const [{ data: deck }, { data: cards }] = await Promise.all([
    supabase.from("decks").select("id, name").eq("id", deckId).maybeSingle(),
    supabase.from("flashcards").select("id, front, back, due_on, interval_days").eq("deck_id", deckId).order("created_at"),
  ]);
  if (!deck) notFound();
  const t = await getTranslations("study.cards");
  const today = userToday(profile);
  const due = (cards ?? []).filter((c) => c.due_on <= today).length;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href="/estudios/flashcards" className="text-sm text-accent hover:underline">← {t("allDecks")}</Link>
          <h2 className="text-xl font-semibold">{deck.name}</h2>
          <p className="text-sm text-muted">{t("deckCounts", { total: cards?.length ?? 0, due })}</p>
        </div>
        {due > 0 ? (
          <Link href={`/estudios/flashcards/${deckId}/repasar`} className={buttonClass("primary")}>{t("review", { count: due })}</Link>
        ) : (
          <p className="text-sm text-muted">{t("nothingDue")}</p>
        )}
      </div>
      <Card>
        <CardTitle>{t("newCard")}</CardTitle>
        <CardForm deckId={deckId} />
      </Card>
      <Card>
        <CardTitle>{t("cardsTitle")}</CardTitle>
        {cards?.length ? (
          <ul className="divide-y divide-border">
            {cards.map((c) => (
              <li key={c.id} className="flex items-start gap-3 py-3 text-sm">
                <div className="grid flex-1 gap-1 sm:grid-cols-2 sm:gap-4">
                  <p className="whitespace-pre-wrap">{c.front}</p>
                  <p className="whitespace-pre-wrap text-muted">{c.back}</p>
                </div>
                <span className="shrink-0 text-xs text-muted">{c.due_on <= today ? t("dueNow") : t("dueOn", { date: c.due_on.slice(8, 10) + "/" + c.due_on.slice(5, 7) })}</span>
                <form action={deleteCard}>
                  <input type="hidden" name="id" value={c.id} />
                  <input type="hidden" name="deck_id" value={deckId} />
                  <button type="submit" className="rounded p-1 text-muted hover:text-danger" aria-label={t("deleteCard")}>
                    <Trash2 className="size-4" strokeWidth={1.75} aria-hidden />
                  </button>
                </form>
              </li>
            ))}
          </ul>
        ) : <p className="text-sm text-muted">{t("noCards")}</p>}
      </Card>
      <form action={deleteDeck}>
        <input type="hidden" name="id" value={deckId} />
        <SubmitButton variant="danger" size="sm">{t("deleteDeck")}</SubmitButton>
      </form>
    </div>
  );
}
