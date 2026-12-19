import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Card } from "@/components/ui/card";
import { SubmitButton } from "@/components/ui/submit-button";
import { requireReadyUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { getSubjects } from "@/features/estudios/queries";
import { NoteForm } from "@/features/estudios/ui/note-form";
import { deleteNote } from "@/features/estudios/actions";
import { isPro } from "@/lib/auth/plan";
import { NoteAi } from "@/features/ia/note-ai";

export default async function NotePage({ params }: PageProps<"/estudios/notas/[id]">) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const { profile } = await requireReadyUser();
  const supabase = await createClient();
  const [{ data: note }, subjects, pro, { data: decks }] = await Promise.all([
    supabase.from("notes").select("id, title, body, subject_id").eq("id", id).maybeSingle(),
    getSubjects(),
    isPro(),
    supabase.from("decks").select("id, name").order("name"),
  ]);
  if (!note) notFound();
  const t = await getTranslations("study.notes");
  return (
    <div className="flex flex-col gap-4">
      <Link href="/estudios/notas" className="text-sm text-accent hover:underline">← {t("back")}</Link>
      <Card><NoteForm key={note.id} note={note} subjects={subjects} /></Card>
      <NoteAi noteId={note.id} pro={pro} consent={!!profile.ai_consent_at} decks={decks ?? []} />
      <form action={deleteNote}>
        <input type="hidden" name="id" value={note.id} />
        <SubmitButton variant="danger" size="sm">{t("delete")}</SubmitButton>
      </form>
    </div>
  );
}
