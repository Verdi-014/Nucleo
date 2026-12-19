/**
 * Row Level Security: cada usuario solo lee y escribe sus propios datos.
 * Crea dos usuarios (A y B) en el Supabase local, da a A una fila en cada tabla
 * y comprueba que B no puede leerla, modificarla, borrarla ni crear filas a nombre de A.
 *
 *   pnpm db:start && pnpm test:integration
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const publishable = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";
const secret = process.env.SUPABASE_SECRET_KEY ?? "";
const isLocal = /127\.0\.0\.1|localhost/.test(url);

async function reachable() {
  if (!url || !publishable || !secret || !isLocal) return false;
  try {
    const r = await fetch(`${url}/auth/v1/health`, { headers: { apikey: publishable } });
    return r.ok;
  } catch {
    return false;
  }
}

const up = await reachable();
const opts = { auth: { persistSession: false, autoRefreshToken: false } };
const PASSWORD = "rls-test-1234";
const META = { display_name: "RLS", birthdate: "2000-01-01", terms_version: "2026-12", terms_accepted: true, health_consent: true };

type Row = Record<string, unknown> & { id?: string };

describe.skipIf(!up)("RLS con dos usuarios", () => {
  const admin = createClient(url, secret, opts);
  const users: { id: string; client: SupabaseClient }[] = [];
  const rowsA: Record<string, Row> = {};
  let A: { id: string; client: SupabaseClient };
  let B: { id: string; client: SupabaseClient };

  async function makeUser(tag: string) {
    const email = `rls-${tag}-${Date.now()}@nucleo.test`;
    const { data, error } = await admin.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true, user_metadata: META });
    if (error || !data.user) throw error;
    const client = createClient(url, publishable, opts);
    const { error: e2 } = await client.auth.signInWithPassword({ email, password: PASSWORD });
    if (e2) throw e2;
    const u = { id: data.user.id, client };
    users.push(u);
    return u;
  }

  async function seedA(table: string, row: object): Promise<Row> {
    const { data, error } = await admin.from(table).insert({ user_id: A.id, ...row }).select().single();
    if (error) throw new Error(`${table}: ${error.message}`);
    rowsA[table] = data as Row;
    return data as Row;
  }

  beforeAll(async () => {
    A = await makeUser("a");
    B = await makeUser("b");
    const subject = await seedA("subjects", { name: "Mates" });
    const assessment = await seedA("assessments", { subject_id: subject.id, title: "Parcial", due_on: "2027-01-20", weight: 40 });
    await seedA("pomodoro_sessions", { subject_id: subject.id, duration_min: 25 });
    const deck = await seedA("decks", { name: "Mazo" });
    const card = await seedA("flashcards", { deck_id: deck.id, front: "¿2+2?", back: "4" });
    await seedA("card_reviews", { card_id: card.id, quality: 4 });
    await seedA("study_blocks", { assessment_id: assessment.id, subject_id: subject.id, date: "2027-01-10", minutes: 30 });
    await seedA("notes", { title: "Apuntes", body: "privado" });
    await seedA("tasks", { title: "Tarea privada" });
    await seedA("weekly_reviews", { week_start: "2026-12-14" });
    await seedA("checkins", { date: "2026-12-19", mood: 2, stress: 4, note: "dato sensible" });
    await seedA("health_logs", { date: "2026-12-19", sleep_hours: 5 });
    const habit = await seedA("habits", { name: "Leer" });
    await seedA("habit_logs", { habit_id: habit.id, date: "2026-12-19" });
    await seedA("wellness_sessions", { kind: "breathing", duration_min: 2 });
    await seedA("journal_entries", { body: "diario privado" });
    await admin.from("subscriptions").upsert({ user_id: A.id, status: "active", stripe_customer_id: "cus_rls" });
    await admin.from("ai_usage").upsert({ user_id: A.id, count: 1 });
  });

  afterAll(async () => {
    for (const u of users) await admin.auth.admin.deleteUser(u.id);
  });

  const OWNED = [
    "subjects", "assessments", "pomodoro_sessions", "decks", "flashcards", "card_reviews", "study_blocks", "notes",
    "tasks", "weekly_reviews", "checkins", "health_logs", "habits", "habit_logs", "wellness_sessions", "journal_entries",
  ];

  // Clave de la fila de A (algunas tablas usan clave compuesta en vez de id)
  const COMPOSITE: Record<string, string[]> = { checkins: ["user_id", "date"], health_logs: ["user_id", "date"], habit_logs: ["habit_id", "date"] };
  const keyOf = (table: string) =>
    Object.fromEntries((COMPOSITE[table] ?? ["id"]).map((k) => [k, rowsA[table][k]])) as Record<string, string>;

  it.each(OWNED)("%s: A ve su fila", async (table) => {
    const { data, error } = await A.client.from(table).select("user_id").match(keyOf(table));
    expect(error).toBeNull();
    expect(data).toHaveLength(1);
  });

  it.each(OWNED)("%s: B no lee, no modifica y no borra lo de A", async (table) => {
    const key = keyOf(table);
    const read = await B.client.from(table).select("*").eq("user_id", A.id);
    expect(read.error).toBeNull();
    expect(read.data).toHaveLength(0);

    // Intento de "robar" la fila cambiando su dueño
    const upd = await B.client.from(table).update({ user_id: B.id }).match(key).select("user_id");
    expect(upd.error).toBeNull();
    expect(upd.data).toHaveLength(0);

    const del = await B.client.from(table).delete().match(key).select("user_id");
    expect(del.error).toBeNull();
    expect(del.data).toHaveLength(0);

    const still = await admin.from(table).select("user_id").match(key);
    expect(still.data).toEqual([{ user_id: A.id }]);
  });

  it.each(OWNED)("%s: B no puede insertar a nombre de A", async (table) => {
    const rest = Object.fromEntries(
      Object.entries(rowsA[table]).filter(([k]) => !["id", "user_id", "created_at", "updated_at", "search"].includes(k)),
    );
    const { error } = await B.client.from(table).insert({ ...rest, user_id: A.id });
    expect(error).not.toBeNull();
  });

  it("B no puede colgar filas suyas de objetos de A (FK compuesta)", async () => {
    const card = await B.client.from("flashcards").insert({ user_id: B.id, deck_id: rowsA.decks.id, front: "x", back: "y" });
    expect(card.error).not.toBeNull();
    const log = await B.client.from("habit_logs").insert({ user_id: B.id, habit_id: rowsA.habits.id, date: "2026-12-18" });
    expect(log.error).not.toBeNull();
  });

  it("profiles: cada uno ve solo el suyo y no puede tocar campos protegidos", async () => {
    const other = await B.client.from("profiles").select("id").eq("id", A.id);
    expect(other.data ?? []).toHaveLength(0);
    const upd = await B.client.from("profiles").update({ display_name: "hack" }).eq("id", A.id).select("id");
    expect(upd.data ?? []).toHaveLength(0);
    const consent = await A.client.from("profiles").update({ consent_status: "granted" }).eq("id", A.id);
    expect(consent.error).not.toBeNull();
  });

  it("subscriptions: solo lectura de la propia; nadie la escribe desde el cliente", async () => {
    expect((await A.client.from("subscriptions").select("status")).data).toEqual([{ status: "active" }]);
    expect((await B.client.from("subscriptions").select("status").eq("user_id", A.id)).data ?? []).toHaveLength(0);
    const ins = await B.client.from("subscriptions").insert({ user_id: B.id, status: "active" });
    expect(ins.error).not.toBeNull();
    const upd = await A.client.from("subscriptions").update({ status: "canceled" }).eq("user_id", A.id).select();
    expect(upd.error !== null || (upd.data ?? []).length === 0).toBe(true);
    expect((await admin.from("subscriptions").select("status").eq("user_id", A.id).single()).data?.status).toBe("active");
  });

  it("ai_usage: B no ve el uso de A ni puede escribir su cuota", async () => {
    expect((await B.client.from("ai_usage").select("count").eq("user_id", A.id)).data ?? []).toHaveLength(0);
    const ins = await B.client.from("ai_usage").insert({ user_id: B.id, count: 0 });
    expect(ins.error).not.toBeNull();
  });

  it("parental_consents: inaccesible desde el cliente", async () => {
    const r = await A.client.from("parental_consents").select("*");
    expect(r.error !== null || (r.data ?? []).length === 0).toBe(true);
  });

  it("is_pro y la búsqueda respetan al usuario de la sesión", async () => {
    expect((await A.client.rpc("is_pro")).data).toBe(true);
    expect((await B.client.rpc("is_pro")).data).toBe(false);
    const search = await B.client.from("notes").select("id").textSearch("search", "privado", { config: "es_unaccent" });
    expect(search.data ?? []).toHaveLength(0);
  });

  it("sin sesión no se lee nada", async () => {
    const anon = createClient(url, publishable, opts);
    for (const table of ["checkins", "journal_entries", "notes"]) {
      const r = await anon.from(table).select("id");
      expect(r.data ?? []).toHaveLength(0);
    }
  });
});

describe.skipIf(up)("RLS (omitido)", () => {
  it("Supabase local no está en marcha: ejecuta `pnpm db:start`", () => {});
});
