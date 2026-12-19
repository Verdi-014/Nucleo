import { getTranslations } from "next-intl/server";
import { Trash2 } from "lucide-react";
import { Card, CardTitle } from "@/components/ui/card";
import { requireReadyUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { userToday } from "@/lib/today";
import { JournalForm } from "@/features/bienestar/ui/journal-form";
import { deleteJournal } from "@/features/bienestar/actions";

export const metadata = { title: "Diario" };

const fmt = (iso: string) => new Intl.DateTimeFormat("es-ES", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(`${iso}T12:00:00Z`));

export default async function JournalPage() {
  const { profile } = await requireReadyUser();
  const t = await getTranslations("wellness.journal");
  const prompts = t.raw("prompts") as string[];
  const today = userToday(profile);
  // Una pregunta distinta cada día
  const prompt = prompts[Number(today.replaceAll("-", "")) % prompts.length];
  const supabase = await createClient();
  const { data: entries } = await supabase.from("journal_entries").select("id, date, body").order("created_at", { ascending: false }).limit(30);
  return (
    <div className="flex flex-col gap-5">
      <Card>
        <CardTitle>{t("title")}</CardTitle>
        <JournalForm prompt={prompt} />
      </Card>
      <Card>
        <CardTitle>{t("entries")}</CardTitle>
        {entries?.length ? (
          <ul className="flex flex-col divide-y divide-border">
            {entries.map((e) => (
              <li key={e.id} className="flex items-start gap-3 py-3">
                <div className="flex-1">
                  <p className="text-xs text-muted first-letter:uppercase">{fmt(e.date)}</p>
                  <p className="mt-1 whitespace-pre-wrap text-sm">{e.body}</p>
                </div>
                <form action={deleteJournal}>
                  <input type="hidden" name="id" value={e.id} />
                  <button type="submit" className="rounded p-1.5 text-muted hover:text-danger" aria-label={t("delete")}>
                    <Trash2 className="size-4" strokeWidth={1.75} aria-hidden />
                  </button>
                </form>
              </li>
            ))}
          </ul>
        ) : <p className="text-sm text-muted">{t("empty")}</p>}
      </Card>
    </div>
  );
}
