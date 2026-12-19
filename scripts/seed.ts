/**
 * Datos de ejemplo para ver Núcleo con contenido.
 *   pnpm seed
 * Crea (o recrea) dos usuarios con datos relativos a hoy (contraseña nucleo1234):
 *   demo@nucleo.test  plan gratuito
 *   pro@nucleo.test   plan Pro (suscripción de prueba sin Stripe) y consentimiento de IA dado
 * Usa la clave secreta: SOLO para desarrollo/local.
 */
import { createClient } from "@supabase/supabase-js";
import { addDays, todayISO, weekStart } from "../src/lib/domain/dates";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secret = process.env.SUPABASE_SECRET_KEY;
if (!url || !secret) throw new Error("Faltan NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SECRET_KEY (.env.local)");
if (!/127\.0\.0\.1|localhost/.test(url) && process.env.SEED_ALLOW_REMOTE !== "1") {
  throw new Error("Por seguridad el seed solo corre contra Supabase local. Usa SEED_ALLOW_REMOTE=1 si de verdad quieres.");
}

const EMAIL = process.env.SEED_EMAIL ?? "demo@nucleo.test";
const PRO_EMAIL = process.env.SEED_PRO_EMAIL ?? "pro@nucleo.test";
const PASSWORD = process.env.SEED_PASSWORD ?? "nucleo1234";
const admin = createClient(url, secret, { auth: { persistSession: false } });
const today = todayISO();
const d = (n: number) => addDays(today, n);
const ts = (n: number, hour = 18) => new Date(`${d(n)}T${String(hour).padStart(2, "0")}:00:00+01:00`).toISOString();

async function must<T>(p: PromiseLike<{ data: T; error: unknown }>, what: string): Promise<NonNullable<T>> {
  const { data, error } = await p;
  if (error) throw new Error(`${what}: ${JSON.stringify(error)}`);
  return data as NonNullable<T>;
}

async function seedUser(EMAIL: string, pro: boolean) {
  // Borra el usuario demo si existe (sus datos caen en cascada)
  const { data: list } = await admin.auth.admin.listUsers({ perPage: 1000 });
  const existing = list?.users.find((u) => u.email === EMAIL);
  if (existing) await admin.auth.admin.deleteUser(existing.id);

  const { data: created, error } = await admin.auth.admin.createUser({
    email: EMAIL,
    password: PASSWORD,
    email_confirm: true,
    user_metadata: { display_name: "Alex", birthdate: "2004-05-12", terms_version: "2026-12", terms_accepted: true, health_consent: true },
  });
  if (error || !created.user) throw error;
  const uid = created.user.id;
  const ins = (table: string, rows: object[]) => admin.from(table).insert(rows, { defaultToNull: false });
  const own = <T extends object>(rows: T[]) => rows.map((r) => ({ user_id: uid, ...r }));

  await must(admin.from("profiles").update({
    weekly_goals: { studyHours: 12, activeBreaks: 5, sleepHours: 8 },
    ...(pro ? { display_name: "Sam", ai_consent_at: new Date().toISOString() } : {}),
  }).eq("id", uid), "profile");
  if (pro) {
    // Suscripción ficticia para probar Pro sin Stripe (no tiene cliente real: el portal no funcionará).
    await must(admin.from("subscriptions").upsert({
      user_id: uid, status: "active", stripe_customer_id: `cus_seed_${uid.slice(0, 8)}`, stripe_subscription_id: `sub_seed_${uid.slice(0, 8)}`,
      current_period_end: new Date(Date.now() + 30 * 86_400_000).toISOString(), cancel_at_period_end: false,
    }), "subscription");
  }

  // ── Estudios ──
  const subjects = await must(
    ins("subjects", own([
      { name: "Cálculo", color: "#2f5bd3", teacher: "Dra. Ruiz", target_grade: 7, schedule: [{ weekday: 0, start: "09:00", end: "11:00", room: "A1" }, { weekday: 2, start: "09:00", end: "11:00", room: "A1" }] },
      { name: "Programación", color: "#6b5bd3", teacher: "Sr. Gómez", target_grade: 8, schedule: [{ weekday: 1, start: "11:30", end: "13:30", room: "Lab 3" }, { weekday: 3, start: "11:30", end: "13:30", room: "Lab 3" }] },
      { name: "Física", color: "#2f8f7a", teacher: "Dr. Navarro", target_grade: 6, schedule: [{ weekday: 4, start: "10:00", end: "12:00", room: "B2" }] },
      { name: "Historia del Arte", color: "#b5612f", teacher: "Dra. Soler", target_grade: 7.5, schedule: [{ weekday: 2, start: "16:00", end: "18:00", room: "C4" }] },
    ])).select("id, name"),
    "subjects",
  );
  const S = Object.fromEntries(subjects.map((s) => [s.name, s.id])) as Record<string, string>;

  const assessments = await must(
    ins("assessments", own([
      { subject_id: S["Cálculo"], kind: "quiz", title: "Parcial 1", due_on: d(-30), weight: 30, grade: 6.5, status: "graded" },
      { subject_id: S["Cálculo"], kind: "assignment", title: "Problemas tema 3", due_on: d(-12), weight: 20, grade: 8, status: "graded" },
      { subject_id: S["Cálculo"], kind: "exam", title: "Examen final", due_on: d(4), weight: 50, is_final: true },
      { subject_id: S["Programación"], kind: "assignment", title: "Práctica 2: grafos", due_on: d(2), weight: 30 },
      { subject_id: S["Programación"], kind: "exam", title: "Examen final", due_on: d(12), weight: 70, is_final: true },
      { subject_id: S["Física"], kind: "exam", title: "Examen final", due_on: d(20), weight: 100, is_final: true },
      { subject_id: S["Historia del Arte"], kind: "assignment", title: "Comentario de obra", due_on: d(9), weight: 40 },
      { subject_id: S["Historia del Arte"], kind: "exam", title: "Examen final", due_on: d(18), weight: 60, is_final: true },
    ])).select("id, title, subject_id"),
    "assessments",
  );
  const calcFinal = assessments.find((a) => a.subject_id === S["Cálculo"] && a.title === "Examen final")!;

  await must(ins("study_blocks", own([
    { assessment_id: calcFinal.id, subject_id: S["Cálculo"], date: d(0), minutes: 60, topic: "Integrales", source: "plan" },
    { assessment_id: calcFinal.id, subject_id: S["Cálculo"], date: d(1), minutes: 75, topic: "Series", source: "plan" },
    { assessment_id: calcFinal.id, subject_id: S["Cálculo"], date: d(2), minutes: 90, topic: "Repaso general", source: "plan" },
    { assessment_id: calcFinal.id, subject_id: S["Cálculo"], date: d(3), minutes: 40, topic: "Simulacro ligero", source: "plan" },
  ])), "study_blocks");

  const ws = weekStart(today);
  await must(ins("pomodoro_sessions", own([
    ...[0, 1, 2].map((i) => ({ subject_id: S["Cálculo"], started_at: ts(Math.min(0, -i), 10 + i), duration_min: 25 })),
    ...[0, 1].map((i) => ({ subject_id: S["Programación"], started_at: ts(-i, 17), duration_min: 25 })),
    { subject_id: S["Física"], started_at: new Date(`${ws}T19:00:00+01:00`).toISOString(), duration_min: 50 },
  ])), "pomodoros");

  const deck = await must(ins("decks", own([{ name: "Derivadas e integrales", subject_id: S["Cálculo"] }])).select("id").single(), "deck");
  const cards = [
    ["Derivada de sen(x)", "cos(x)"], ["Derivada de eˣ", "eˣ"], ["Derivada de ln(x)", "1/x"],
    ["Regla de la cadena", "(f∘g)′(x) = f′(g(x)) · g′(x)"], ["∫ 1/x dx", "ln|x| + C"], ["∫ cos(x) dx", "sen(x) + C"],
    ["Teorema fundamental del cálculo", "Si F′ = f, entonces ∫ₐᵇ f = F(b) − F(a)"], ["Derivada de tan(x)", "1/cos²(x)"],
    ["∫ eˣ dx", "eˣ + C"], ["Regla de L'Hôpital", "Para 0/0 o ∞/∞: lím f/g = lím f′/g′"],
  ];
  await must(ins("flashcards", own(cards.map(([front, back], i) => ({
    deck_id: deck.id, front, back,
    ...(i < 4 ? { repetitions: 2, interval_days: 6, ease: 2.5, due_on: d(i - 1) } : {}),
  })))), "flashcards");

  await must(ins("notes", own([
    { subject_id: S["Cálculo"], title: "Integración por partes", body: "∫ u dv = uv − ∫ v du.\nElegir u con la regla ALPES: arcos, logaritmos, polinomios, exponenciales, senos.\nEjemplo: ∫ x·eˣ dx = x·eˣ − eˣ + C." },
    { subject_id: S["Programación"], title: "Recorridos de grafos", body: "BFS usa cola y encuentra caminos mínimos en grafos no ponderados. DFS usa pila (o recursión) y sirve para detectar ciclos y ordenación topológica." },
    { subject_id: S["Historia del Arte"], title: "Barroco: claves", body: "Movimiento, contraste de luces (claroscuro), teatralidad. Bernini, Caravaggio, Velázquez. Las Meninas (1656)." },
  ])), "notes");

  // ── Organización ──
  const tasks = await must(ins("tasks", own([
    { title: "Terminar práctica de grafos", priority: 3, due_on: d(2), estimated_min: 180, subject_id: S["Programación"] },
    { title: "Pedir tutoría de Cálculo", priority: 2, due_on: d(0), estimated_min: 10, subject_id: S["Cálculo"] },
    { title: "Leer capítulo 4 de Física", priority: 2, due_on: d(5), estimated_min: 60, subject_id: S["Física"] },
    { title: "Elegir obra para el comentario", priority: 2, due_on: d(-1), estimated_min: 30, subject_id: S["Historia del Arte"] },
    { title: "Renovar abono transporte", priority: 1, due_on: d(6), estimated_min: 15 },
    { title: "Repasar flashcards", priority: 2, due_on: d(0), estimated_min: 15, recurrence: { freq: "daily" } },
    { title: "Lavar ropa", priority: 1, due_on: d(8), estimated_min: 30, recurrence: { freq: "weekly", weekdays: [5] } },
    { title: "Llamar a la abuela", priority: 1, status: "inbox" },
    { title: "Enviar correo al grupo de trabajo", priority: 2, due_on: d(-2), status: "done", completed_at: ts(-2) },
    { title: "Imprimir apuntes", priority: 1, due_on: d(-1), status: "done", completed_at: ts(-1) },
  ])).select("id, title"), "tasks");
  const practica = tasks.find((t) => t.title.startsWith("Terminar práctica"))!;
  await must(ins("tasks", own([
    { parent_id: practica.id, title: "Implementar BFS", priority: 2, status: "done", completed_at: ts(-1) },
    { parent_id: practica.id, title: "Implementar Dijkstra", priority: 2 },
    { parent_id: practica.id, title: "Escribir la memoria", priority: 2 },
  ])), "subtasks");

  // ── Bienestar ──
  const moods = [4, 3, 4, 3, 2, 3, 4, 4, 3, 3];
  const stress = [2, 3, 2, 3, 4, 3, 2, 3, 4, 4];
  const energy = [4, 3, 4, 3, 2, 3, 4, 3, 3, 3];
  const sleep = [7.5, 6.5, 8, 7, 5.5, 6, 8.5, 7, 6.5, 7];
  await must(ins("checkins", own(moods.map((m, i) => ({ date: d(i - 10), mood: m, stress: stress[i], energy: energy[i] })))), "checkins");
  await must(ins("health_logs", own(sleep.map((s, i) => ({
    date: d(i - 10), sleep_hours: s, water_glasses: 5 + (i % 4), movement_min: [20, 45, 0, 30, 60, 15, 40, 25, 0, 35][i],
    meals: { desayuno: i % 3 !== 0, comida: true, cena: true },
  })))), "health_logs");

  const habits = await must(ins("habits", own([{ name: "Leer 10 páginas" }, { name: "Sin móvil en la cama" }, { name: "Estirar 5 minutos" }])).select("id, name"), "habits");
  const logDays: Record<string, number[]> = {
    "Leer 10 páginas": [-1, -2, -3, -5, -6, -7],
    "Sin móvil en la cama": [-1, -2, -4, -5],
    "Estirar 5 minutos": [-3, -4, -8],
  };
  await must(ins("habit_logs", habits.flatMap((h) => (logDays[h.name] ?? []).map((n) => ({ user_id: uid, habit_id: h.id, date: d(n) })))), "habit_logs");

  await must(ins("wellness_sessions", own([
    { kind: "active_break", duration_min: 4, taken_at: ts(-4, 12) },
    { kind: "active_break", duration_min: 3, taken_at: ts(-6, 17) },
    { kind: "breathing", duration_min: 2, taken_at: ts(-2, 22) },
  ])), "wellness");

  await must(ins("journal_entries", own([
    { date: d(-3), body: "Semana intensa con la práctica, pero hoy por fin me salió el BFS." },
    { date: d(-1), body: "Algo cansado. Mañana intento acostarme antes." },
  ])), "journal");

  console.log(`✓ ${EMAIL} / ${PASSWORD}${pro ? " (Pro)" : ""}`);
}

async function main() {
  await seedUser(EMAIL, false);
  await seedUser(PRO_EMAIL, true);
  console.log("✓ Seed listo.");
}

main().catch((e) => {
  console.error("✗ Seed falló:", e.message ?? e);
  process.exit(1);
});
