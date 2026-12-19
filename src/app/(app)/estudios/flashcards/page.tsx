import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { ChevronRight } from "lucide-react";
import { Card, CardTitle } from "@/components/ui/card";
import { requireReadyUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { getSubjects } from "@/features/estudios/queries";
import { DeckForm } from "@/features/estudios/ui/flashcard-forms";
import { FREE_FLASHCARD_LIMIT, isPro } from "@/lib/auth/plan";
import { userToday } from "@/lib/today";

export const metadata = { title: "Flashcards" };

export default async function DecksPage() {
  const { profile } = await requireReadyUser();
  const t = await getTranslations("study.cards");
  const supabase = await createClient();
  const today = userToday(profile);
  const [subjects, decks, cards, pro] = await Promise.all([
    getSubjects(),
    supabase.from("decks").select("id, name, subject_id").order("created_at"),
    supabase.from("flashcards").select("deck_id, due_on"),
    isPro(),
  ]);
  const color = new Map(subjects.map((s) => [s.id, s]));
  const total = cards.data?.length ?? 0;

  return (
    <div className="flex flex-col gap-5">
      {!pro && (
        <p className="text-sm text-muted">
          {t("freeUsage", { used: total, limit: FREE_FLASHCARD_LIMIT })}{" "}
          <Link href="/perfil/suscripcion" className="text-accent underline">{t("goPro")}</Link>
        </p>
      )}
      <ul className="grid gap-3 sm:grid-cols-2">
        {(decks.data ?? []).map((d) => {
          const inDeck = (cards.data ?? []).filter((c) => c.deck_id === d.id);
          const due = inDeck.filter((c) => c.due_on <= today).length;
          const subj = d.subject_id ? color.get(d.subject_id) : null;
          return (
            <li key={d.id}>
              <Link href={`/estudios/flashcards/${d.id}`} className="flex items-center gap-3 rounded-[var(--radius-card)] border border-border bg-surface p-4 hover:border-border-strong">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{d.name}</p>
                  <p className="text-xs text-muted">
                    {subj && <><span className="mr-1 inline-block size-2 rounded-full align-middle" style={{ background: subj.color }} aria-hidden />{subj.name} · </>}
                    {t("deckCounts", { total: inDeck.length, due })}
                  </p>
                </div>
                {due > 0 && <span className="rounded-full bg-accent px-2 py-0.5 text-xs font-medium text-accent-fg">{due}</span>}
                <ChevronRight className="size-4 text-muted" aria-hidden />
              </Link>
            </li>
          );
        })}
      </ul>
      {!decks.data?.length && <p className="text-sm text-muted">{t("noDecks")}</p>}
      <Card>
        <CardTitle>{t("newDeck")}</CardTitle>
        <DeckForm subjects={subjects} />
      </Card>
    </div>
  );
}
