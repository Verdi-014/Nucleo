import "server-only";
import { createClient } from "@/lib/supabase/server";
import { addDays, lastNDays, todayISO } from "@/lib/domain/dates";
import { computeStreak } from "@/lib/domain/streaks";
import { isHighLoad } from "@/lib/domain/today-rules";

export type HealthLog = { date: string; sleep_hours: number | null; water_glasses: number | null; movement_min: number | null; meals: Record<string, boolean> };
export type Checkin = { date: string; mood: number | null; stress: number | null; energy: number | null; note: string | null };

export async function getRecentWellness(tz: string, days = 14) {
  const supabase = await createClient();
  const today = todayISO(tz);
  const from = addDays(today, -(days - 1));
  const [health, checkins, sessions] = await Promise.all([
    supabase.from("health_logs").select("date, sleep_hours, water_glasses, movement_min, meals").gte("date", from).order("date"),
    supabase.from("checkins").select("date, mood, stress, energy, note").gte("date", from).order("date"),
    supabase.from("wellness_sessions").select("kind, duration_min, taken_at").gte("taken_at", new Date(Date.parse(`${from}T00:00:00Z`) - 86_400_000).toISOString()),
  ]);
  const h = (health.data ?? []).map((r) => ({ ...r, sleep_hours: r.sleep_hours != null ? Number(r.sleep_hours) : null })) as HealthLog[];
  const c = (checkins.data ?? []) as Checkin[];
  const dates = lastNDays(today, days);
  const stress4 = lastNDays(today, 4).map((d) => c.find((x) => x.date === d)?.stress ?? null);
  const s = (sessions.data ?? []).map((x) => ({ ...x, date: todayISO(tz, new Date(x.taken_at)) }));
  return {
    today,
    dates,
    health: new Map(h.map((r) => [r.date, r])),
    checkins: new Map(c.map((r) => [r.date, r])),
    sessions: s,
    highLoad: isHighLoad(stress4),
  };
}

export async function getHabits(today: string) {
  const supabase = await createClient();
  const [habits, logs] = await Promise.all([
    supabase.from("habits").select("id, name").eq("archived", false).order("created_at"),
    supabase.from("habit_logs").select("habit_id, date").gte("date", addDays(today, -400)),
  ]);
  const byHabit = new Map<string, string[]>();
  for (const l of logs.data ?? []) byHabit.set(l.habit_id, [...(byHabit.get(l.habit_id) ?? []), l.date]);
  const week = lastNDays(today, 7);
  return (habits.data ?? []).map((h) => {
    const dates = byHabit.get(h.id) ?? [];
    const set = new Set(dates);
    return { id: h.id, name: h.name, streak: computeStreak(dates, today), week: week.map((d) => ({ date: d, done: set.has(d) })) };
  });
}
