import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { log } from "@/lib/log";

// Todas las tablas con datos del usuario (lectura con su propia sesión: la RLS limita a sus filas).
const TABLES: Record<string, string> = {
  profiles: "*",
  subscriptions: "status, price_id, current_period_end, cancel_at_period_end, updated_at",
  subjects: "*",
  assessments: "*",
  pomodoro_sessions: "*",
  decks: "*",
  flashcards: "*",
  card_reviews: "*",
  study_blocks: "*",
  notes: "id, subject_id, title, body, created_at, updated_at",
  tasks: "*",
  weekly_reviews: "*",
  checkins: "*",
  health_logs: "*",
  habits: "*",
  habit_logs: "*",
  wellness_sessions: "*",
  journal_entries: "*",
  ai_usage: "day, count",
};
const PAGE = 1000;

/** Exportación de todos mis datos en JSON (derecho de acceso y portabilidad, RGPD arts. 15 y 20). */
export async function GET() {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "unauthenticated" }, { status: 401 });
  const supabase = await createClient();
  const data: Record<string, unknown[]> = {};
  for (const [table, cols] of Object.entries(TABLES)) {
    const rows: unknown[] = [];
    for (let from = 0; from < 50 * PAGE; from += PAGE) {
      const { data: page, error } = await supabase.from(table).select(cols).range(from, from + PAGE - 1);
      if (error) {
        log.error("export.failed", error, { table });
        return NextResponse.json({ error: "export_failed" }, { status: 500 });
      }
      rows.push(...(page ?? []));
      if (!page || page.length < PAGE) break;
    }
    data[table] = rows;
  }
  const body = JSON.stringify({ exportedAt: new Date().toISOString(), app: "Núcleo", account: { id: user.id, email: user.email, createdAt: user.created_at }, data }, null, 2);
  const date = new Date().toISOString().slice(0, 10);
  return new NextResponse(body, {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="nucleo-mis-datos-${date}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
