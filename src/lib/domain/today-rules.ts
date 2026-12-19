import { addDays, diffDays, isSunday } from "./dates";

export type PlanTask = {
  id: string;
  title: string;
  priority: 1 | 2 | 3;
  due_on: string | null;
  estimated_min: number | null;
  pinned_on: string | null;
};
export type PlanExam = { id: string; title: string; subjectName: string; due_on: string };

export type TodayInput = {
  today: string;
  freeMinutesToday: number;
  sleepHours?: number | null;
  mood?: number | null;
  energy?: number | null;
  /** Estrés de los últimos días (incluido hoy), null si no hubo check-in */
  recentStress: (number | null)[];
  /** Días desde la última pausa activa; null si nunca */
  daysSinceActiveBreak: number | null;
  tasks: PlanTask[];
  exams: PlanExam[];
  nextWeekOverloaded?: boolean;
};

export type RuleMessage = {
  key: "lowEnergy" | "highLoad" | "examSoon" | "breaks" | "sundayReview" | "sundayOverload";
  params?: Record<string, string | number>;
};

export type TodayPlan = {
  lowEnergy: boolean;
  highLoad: boolean;
  capacityMin: number;
  priorities: (PlanTask & { urgent: boolean })[];
  suggestedStudyMin: number;
  examSoon: (PlanExam & { daysLeft: number }) | null;
  messages: RuleMessage[];
};

export const RULES = {
  lowSleepHours: 6,
  lowMoodOrEnergy: 2,
  lowEnergyCapacity: 0.6,
  highStress: 4,
  highStressDays: 3,
  highStressWindow: 4,
  highLoadCapacity: 0.8,
  examWindowDays: 7,
  baseStudyMin: 30,
  examBoostPerDay: 15,
  maxStudyMin: 120,
  breakReminderDays: 3,
  maxPriorities: 3,
} as const;

const round5 = (n: number) => Math.max(0, Math.round(n / 5) * 5);

/** Reglas deterministas que conectan sueño/ánimo/estrés, tareas y exámenes. */
/** Modo carga alta: estrés ≥ 4 en al menos 3 de los últimos 4 días (lista ordenada, el último es hoy). */
export function isHighLoad(recentStress: (number | null)[]): boolean {
  const window = recentStress.slice(-RULES.highStressWindow);
  return window.filter((s) => s != null && s >= RULES.highStress).length >= RULES.highStressDays;
}

export function buildTodayPlan(input: TodayInput): TodayPlan {
  const { today } = input;
  const messages: RuleMessage[] = [];

  // 1. Poco sueño o ánimo/energía bajos → menos carga, solo lo urgente.
  const lowEnergy =
    (input.sleepHours != null && input.sleepHours < RULES.lowSleepHours) ||
    (input.mood != null && input.mood <= RULES.lowMoodOrEnergy) ||
    (input.energy != null && input.energy <= RULES.lowMoodOrEnergy);

  // 2. Estrés alto varios días → modo carga alta.
  const highLoad = isHighLoad(input.recentStress);

  let capacity = input.freeMinutesToday;
  if (lowEnergy) capacity *= RULES.lowEnergyCapacity;
  if (highLoad) capacity *= RULES.highLoadCapacity;
  const capacityMin = round5(capacity);

  if (lowEnergy) messages.push({ key: "lowEnergy", params: { percent: Math.round(RULES.lowEnergyCapacity * 100) } });
  if (highLoad) messages.push({ key: "highLoad" });

  // Prioridades
  const tomorrow = addDays(today, 1);
  const isUrgent = (t: PlanTask) => t.priority === 3 || (t.due_on != null && t.due_on <= tomorrow);
  const rank = (t: PlanTask) => [
    t.pinned_on === today ? 0 : 1,
    t.due_on != null && t.due_on < today ? 0 : 1,
    t.due_on ?? "9999-12-31",
    -t.priority,
  ];
  const candidates = input.tasks
    .filter((t) => !lowEnergy || isUrgent(t) || t.pinned_on === today)
    .sort((a, b) => {
      const ra = rank(a), rb = rank(b);
      for (let i = 0; i < ra.length; i++) if (ra[i] !== rb[i]) return ra[i] < rb[i] ? -1 : 1;
      return 0;
    });
  const maxPriorities = highLoad ? 2 : RULES.maxPriorities;
  const priorities = candidates.slice(0, maxPriorities).map((t) => ({ ...t, urgent: isUrgent(t) }));

  // 3. Examen a menos de 7 días → más estudio sugerido (limitado por la capacidad).
  const upcoming = input.exams
    .map((e) => ({ ...e, daysLeft: diffDays(today, e.due_on) }))
    .filter((e) => e.daysLeft >= 0 && e.daysLeft < RULES.examWindowDays)
    .sort((a, b) => a.daysLeft - b.daysLeft);
  const examSoon = upcoming[0] ?? null;

  let study: number = RULES.baseStudyMin;
  if (examSoon) {
    study = Math.min(RULES.maxStudyMin, RULES.baseStudyMin + (RULES.examWindowDays - examSoon.daysLeft) * RULES.examBoostPerDay);
    messages.push({ key: "examSoon", params: { title: examSoon.subjectName ? `${examSoon.subjectName} · ${examSoon.title}` : examSoon.title, days: examSoon.daysLeft, minutes: round5(Math.min(study, capacityMin * 0.6)) } });
  }
  const studyShare = highLoad ? 0.5 : 0.6;
  const suggestedStudyMin = round5(Math.min(study, capacityMin * studyShare));

  // 4. Varios días sin pausas activas → sugerencia amable.
  if (input.daysSinceActiveBreak == null || input.daysSinceActiveBreak >= RULES.breakReminderDays) {
    messages.push({ key: "breaks" });
  }

  // 5. Domingo → revisión semanal (y aviso si la próxima semana está sobrecargada).
  if (isSunday(today)) {
    messages.push({ key: input.nextWeekOverloaded ? "sundayOverload" : "sundayReview" });
  }

  return { lowEnergy, highLoad, capacityMin, priorities, suggestedStudyMin, examSoon, messages };
}
