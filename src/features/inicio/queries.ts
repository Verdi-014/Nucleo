import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/lib/auth/session";
import { addDays, diffDays, todayISO, weekDates, weekStart, weekdayIndex } from "@/lib/domain/dates";
import { computeStreak } from "@/lib/domain/streaks";
import { buildTodayPlan, type PlanTask } from "@/lib/domain/today-rules";
import { weekLoad } from "@/lib/domain/overload";

export type AreaProgress = { estudios: number; organizacion: number; bienestar: number; perfil: number };

const clamp01 = (n: number) => Math.max(0, Math.min(1, Number.isFinite(n) ? n : 0));

/** Todo lo que necesita Inicio en una sola pasada (consultas en paralelo, RLS del usuario). */
export async function getHomeData(profile: Profile) {
  const supabase = await createClient();
  const tz = profile.timezone || "Europe/Madrid";
  const today = todayISO(tz);
  const ws = weekStart(today);
  const local = (ts: string) => todayISO(tz, new Date(ts));
  const sinceTs = new Date(Date.parse(`${ws}T00:00:00Z`) - 86_400_000).toISOString();
  const nextWs = addDays(ws, 7);

  const [checkins, health, lastBreak, tasks, examRes, activity, pomodoros, doneTasks, breaksWeek, blocks] = await Promise.all([
    supabase.from("checkins").select("date, mood, energy, stress").gte("date", addDays(today, -6)).order("date"),
    supabase.from("health_logs").select("sleep_hours").eq("date", today).maybeSingle(),
    supabase.from("wellness_sessions").select("taken_at").eq("kind", "active_break").order("taken_at", { ascending: false }).limit(1).maybeSingle(),
    supabase.from("tasks").select("id, title, priority, due_on, estimated_min, pinned_on").neq("status", "done").is("parent_id", null).limit(300),
    supabase.from("assessments").select("id, title, due_on, kind, subjects(name, color)").eq("status", "pending").gte("due_on", today).order("due_on").limit(20),
    supabase.from("activity_days").select("date").gte("date", addDays(today, -400)),
    supabase.from("pomodoro_sessions").select("started_at, duration_min").gte("started_at", sinceTs),
    supabase.from("tasks").select("completed_at, due_on").eq("status", "done").gte("completed_at", sinceTs),
    supabase.from("wellness_sessions").select("taken_at").eq("kind", "active_break").gte("taken_at", sinceTs),
    supabase.from("study_blocks").select("date, minutes").gte("date", ws).lt("date", addDays(nextWs, 7)),
  ]);
  const examRows = examRes.data;

  const todayCheckin = checkins.data?.find((c) => c.date === today) ?? null;
  const stressByDay = Array.from({ length: 4 }, (_, i) => {
    const d = addDays(today, i - 3);
    return checkins.data?.find((c) => c.date === d)?.stress ?? null;
  });
  const daysSinceActiveBreak = lastBreak.data ? diffDays(local(lastBreak.data.taken_at), today) : null;

  const exams = (examRows ?? []).map((e) => {
    const subj = (Array.isArray(e.subjects) ? e.subjects[0] : e.subjects) as { name: string; color: string } | null;
    return { id: e.id, title: e.title, due_on: e.due_on, kind: e.kind as string, subjectName: subj?.name ?? "", color: subj?.color ?? "#2f5bd3" };
  });

  const openTasks = (tasks.data ?? []) as PlanTask[];

  // Sobrecarga de la semana que viene (para el aviso del domingo)
  const nextWeekItems = [
    ...openTasks.filter((t) => t.due_on && t.due_on >= nextWs && t.due_on < addDays(nextWs, 7)).map((t) => ({ date: t.due_on, minutes: t.estimated_min ?? 30 })),
    ...(blocks.data ?? []).map((b) => ({ date: b.date as string, minutes: b.minutes as number })),
  ];
  const nextWeek = weekLoad(nextWs, nextWeekItems, profile.free_minutes);

  const plan = buildTodayPlan({
    today,
    freeMinutesToday: profile.free_minutes[weekdayIndex(today)] ?? 120,
    sleepHours: health.data?.sleep_hours != null ? Number(health.data.sleep_hours) : null,
    mood: todayCheckin?.mood ?? null,
    energy: todayCheckin?.energy ?? null,
    recentStress: stressByDay,
    daysSinceActiveBreak,
    tasks: openTasks,
    exams: exams.filter((e) => e.kind === "exam"),
    nextWeekOverloaded: nextWeek.overloaded,
  });

  // Progreso semanal por área (0..1) para el brillo de las formas
  const week = new Set(weekDates(today));
  const studyMin = (pomodoros.data ?? []).filter((p) => week.has(local(p.started_at))).reduce((s, p) => s + p.duration_min, 0);
  const doneThisWeek = (doneTasks.data ?? []).filter((t) => t.completed_at && week.has(local(t.completed_at))).length;
  const pendingThisWeek = openTasks.filter((t) => t.due_on && week.has(t.due_on)).length;
  const checkinDays = (checkins.data ?? []).filter((c) => week.has(c.date)).length;
  const breaks = (breaksWeek.data ?? []).filter((b) => week.has(local(b.taken_at))).length;
  const activeDates = (activity.data ?? []).map((a) => a.date as string);
  const activeThisWeek = activeDates.filter((d) => week.has(d)).length;
  const goals = profile.weekly_goals;

  const progress: AreaProgress = {
    estudios: clamp01(studyMin / Math.max(60, goals.studyHours * 60)),
    organizacion: clamp01(doneThisWeek / Math.max(1, doneThisWeek + pendingThisWeek)),
    bienestar: clamp01((checkinDays + breaks) / (7 + Math.max(1, goals.activeBreaks))),
    perfil: clamp01(activeThisWeek / 7),
  };

  return {
    today,
    plan,
    checkin: { mood: todayCheckin?.mood ?? null, energy: todayCheckin?.energy ?? null, sleep: health.data?.sleep_hours != null ? Number(health.data.sleep_hours) : null },
    nextExam: exams.find((e) => e.kind === "exam") ?? exams[0] ?? null,
    streak: computeStreak(activeDates, today),
    progress,
  };
}
