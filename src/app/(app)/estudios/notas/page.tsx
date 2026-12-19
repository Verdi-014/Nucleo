import Link from "next/link";
import { getFormatter, getTranslations } from "next-intl/server";
import { Plus, Search } from "lucide-react";
import { buttonClass } from "@/components/ui/button";
import { inputClass } from "@/components/ui/styles";
import { requireReadyUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { getSubjects } from "@/features/estudios/queries";

export const metadata = { title: "Notas" };

export default async function NotesPage({ searchParams }: PageProps<"/estudios/notas">) {
  await requireReadyUser();
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 100) : "";
  const subject = typeof sp.asignatura === "string" && /^[0-9a-f-]{36}$/.test(sp.asignatura) ? sp.asignatura : "";
  const t = await getTranslations("study.notes");
  const f = await getFormatter();
  const supabase = await createClient();
  let query = supabase.from("notes").select("id, title, body, subject_id, updated_at").order("updated_at", { ascending: false }).limit(100);
  if (q) query = query.textSearch("search", q, { type: "websearch", config: "es_unaccent" });
  if (subject) query = query.eq("subject_id", subject);
  const [subjects, { data: notes }] = await Promise.all([getSubjects(), query]);
  const subj = new Map(subjects.map((s) => [s.id, s]));

  return (
    <div className="flex flex-col gap-5">
      <form role="search" className="flex flex-wrap gap-2" action="/estudios/notas">
        <label htmlFor="notes-q" className="sr-only">{t("search")}</label>
        <div className="relative min-w-48 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
          <input id="notes-q" name="q" type="search" defaultValue={q} placeholder={t("searchPlaceholder")} className={`${inputClass} pl-9`} />
        </div>
        <label htmlFor="notes-subject" className="sr-only">{t("subject")}</label>
        <select id="notes-subject" name="asignatura" defaultValue={subject} className={`${inputClass} w-auto`}>
          <option value="">{t("all")}</option>
          {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
        <button type="submit" className={buttonClass("secondary")}>{t("search")}</button>
        <Link href="/estudios/notas/nueva" className={buttonClass("primary")}>
          <Plus className="size-4" aria-hidden /> {t("new")}
        </Link>
      </form>
      {q && <p className="text-sm text-muted" role="status">{t("results", { count: notes?.length ?? 0, q })}</p>}
      {notes?.length ? (
        <ul className="grid gap-3 sm:grid-cols-2">
          {notes.map((n) => {
            const s = n.subject_id ? subj.get(n.subject_id) : null;
            return (
              <li key={n.id}>
                <Link href={`/estudios/notas/${n.id}`} className="flex h-full flex-col gap-1 rounded-[var(--radius-card)] border border-border bg-surface p-4 hover:border-border-strong">
                  <span className="font-medium">{n.title}</span>
                  <span className="line-clamp-2 text-sm text-muted">{n.body || "—"}</span>
                  <span className="mt-auto pt-2 text-xs text-muted">
                    {s && <><span className="mr-1 inline-block size-2 rounded-full align-middle" style={{ background: s.color }} aria-hidden />{s.name} · </>}
                    {f.relativeTime(new Date(n.updated_at))}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : <p className="text-sm text-muted">{q ? t("noResults") : t("empty")}</p>}
    </div>
  );
}
