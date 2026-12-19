import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Card } from "@/components/ui/card";
import { requireReadyUser } from "@/lib/auth/session";
import { getSubjects } from "@/features/estudios/queries";
import { NoteForm } from "@/features/estudios/ui/note-form";

export const metadata = { title: "Nueva nota" };

export default async function NewNotePage({ searchParams }: PageProps<"/estudios/notas/nueva">) {
  await requireReadyUser();
  const sp = await searchParams;
  const t = await getTranslations("study.notes");
  const subjects = await getSubjects();
  const subject_id = typeof sp.asignatura === "string" ? sp.asignatura : null;
  return (
    <div className="flex flex-col gap-3">
      <Link href="/estudios/notas" className="text-sm text-accent hover:underline">← {t("back")}</Link>
      <Card><NoteForm subjects={subjects} note={{ subject_id }} /></Card>
    </div>
  );
}
