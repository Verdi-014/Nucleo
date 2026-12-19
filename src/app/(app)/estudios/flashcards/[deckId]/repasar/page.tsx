import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { requireReadyUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { Review } from "@/features/estudios/ui/review";
import { userToday } from "@/lib/today";

export const metadata = { title: "Repaso" };

export default async function ReviewPage({ params }: PageProps<"/estudios/flashcards/[deckId]/repasar">) {
  const { deckId } = await params;
  if (!/^[0-9a-f-]{36}$/.test(deckId)) notFound();
  const { profile } = await requireReadyUser();
  const supabase = await createClient();
  const { data: deck } = await supabase.from("decks").select("name").eq("id", deckId).maybeSingle();
  if (!deck) notFound();
  const { data: cards } = await supabase
    .from("flashcards")
    .select("id, front, back")
    .eq("deck_id", deckId)
    .lte("due_on", userToday(profile))
    .order("due_on")
    .limit(100);
  const t = await getTranslations("study.cards");
  return (
    <div className="mx-auto max-w-xl">
      <h2 className="mb-4 text-lg font-semibold">{t("reviewing", { deck: deck.name })}</h2>
      <Review cards={cards ?? []} deckId={deckId} />
    </div>
  );
}
