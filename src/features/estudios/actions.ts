"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser, getProfile } from "@/lib/auth/session";
import { fail, ok, parseForm, emptyToNull, type ActionResult } from "@/lib/actions";
import { reviewCard, type Grade } from "@/lib/domain/sm2";
import { addDays, todayISO } from "@/lib/domain/dates";
import { log } from "@/lib/log";
import { ASSESSMENT_KINDS } from "./constants";

const uuid = z.string().uuid();
const optUuid = z.preprocess(emptyToNull, uuid.nullable());
const time = z.string().regex(/^\d{2}:\d{2}$/);
const asArray = (v: unknown) => (v == null ? [] : Array.isArray(v) ? v : [v]);
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

const revalidateStudy = () => revalidatePath("/", "layout");

// ───────── Asignaturas ─────────
const subjectSchema = z.object({
  id: optUuid.optional(),
  name: z.string().trim().min(1).max(80),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  teacher: z.string().trim().max(80).optional().default(""),
  target_grade: z.preprocess(emptyToNull, z.coerce.number().min(0).max(10).nullable()),
  weekday: z.preprocess(asArray, z.array(z.coerce.number().int().min(0).max(6))).default([]),
  start: z.preprocess(asArray, z.array(time)).default([]),
  end: z.preprocess(asArray, z.array(time)).default([]),
  room: z.preprocess(asArray, z.array(z.string().max(30))).default([]),
});

export async function saveSubject(_p: ActionResult, fd: FormData): Promise<ActionResult> {
  const d = parseForm(subjectSchema, fd);
  if (!d) return fail("invalid");
  const schedule = d.weekday
    .map((weekday, i) => ({ weekday, start: d.start[i], end: d.end[i], room: d.room[i] || undefined }))
    .filter((s) => s.start && s.end && s.start < s.end)
    .slice(0, 14);
  const { supabase } = await requireUser();
  const row = { name: d.name, color: d.color, teacher: d.teacher || null, target_grade: d.target_grade, schedule };
  const { error } = d.id
    ? await supabase.from("subjects").update(row).eq("id", d.id)
    : await supabase.from("subjects").insert(row);
  if (error) {
    log.error("subject.save_failed", error);
    return fail();
  }
  revalidateStudy();
  return ok();
}

export async function deleteSubject(fd: FormData) {
  const id = uuid.safeParse(fd.get("id"));
  if (!id.success) return;
  const { supabase } = await requireUser();
  await supabase.from("subjects").delete().eq("id", id.data);
  revalidateStudy();
  redirect("/estudios");
}

// ───────── Evaluaciones ─────────
const assessmentSchema = z.object({
  subject_id: uuid,
  kind: z.enum(ASSESSMENT_KINDS),
  title: z.string().trim().min(1).max(120),
  due_on: isoDate,
  weight: z.coerce.number().min(0).max(100),
  is_final: z.preprocess((v) => v === "on", z.boolean()),
});

export async function createAssessment(_p: ActionResult, fd: FormData): Promise<ActionResult> {
  const d = parseForm(assessmentSchema, fd);
  if (!d) return fail("invalid");
  const { supabase } = await requireUser();
  const { error } = await supabase.from("assessments").insert(d);
  if (error) {
    log.error("assessment.create_failed", error);
    return fail();
  }
  revalidateStudy();
  return ok();
}

const gradeSchema = z.object({
  id: uuid,
  grade: z.preprocess(emptyToNull, z.coerce.number().min(0).max(10).nullable()),
  status: z.enum(["pending", "done", "graded"]).optional(),
});

export async function updateAssessment(_p: ActionResult, fd: FormData): Promise<ActionResult> {
  const d = parseForm(gradeSchema, fd);
  if (!d) return fail("invalid");
  const { supabase } = await requireUser();
  const status = d.grade != null ? "graded" : (d.status ?? "pending");
  const { error } = await supabase.from("assessments").update({ grade: d.grade, status }).eq("id", d.id);
  if (error) return fail();
  revalidateStudy();
  return ok();
}

export async function deleteAssessment(fd: FormData) {
  const id = uuid.safeParse(fd.get("id"));
  if (!id.success) return;
  const { supabase } = await requireUser();
  await supabase.from("assessments").delete().eq("id", id.data);
  revalidateStudy();
}

// ───────── Pomodoro ─────────
export async function logPomodoro(subjectId: string | null, minutes: number): Promise<ActionResult> {
  const m = z.number().int().min(1).max(180).safeParse(Math.round(minutes));
  const s = subjectId ? uuid.safeParse(subjectId) : { success: true as const, data: null };
  if (!m.success || !s.success) return fail("invalid");
  const { supabase } = await requireUser();
  const { error } = await supabase.from("pomodoro_sessions").insert({
    subject_id: s.data,
    duration_min: m.data,
    started_at: new Date(Date.now() - m.data * 60_000).toISOString(),
  });
  if (error) return fail();
  revalidatePath("/estudios/pomodoro");
  revalidatePath("/inicio");
  return ok();
}

// ───────── Flashcards ─────────
const deckSchema = z.object({ name: z.string().trim().min(1).max(80), subject_id: optUuid });

export async function createDeck(_p: ActionResult, fd: FormData): Promise<ActionResult> {
  const d = parseForm(deckSchema, fd);
  if (!d) return fail("invalid");
  const { supabase } = await requireUser();
  const { error } = await supabase.from("decks").insert(d);
  if (error) return fail();
  revalidatePath("/estudios/flashcards");
  return ok();
}

export async function deleteDeck(fd: FormData) {
  const id = uuid.safeParse(fd.get("id"));
  if (!id.success) return;
  const { supabase } = await requireUser();
  await supabase.from("decks").delete().eq("id", id.data);
  revalidatePath("/estudios/flashcards");
  redirect("/estudios/flashcards");
}

const cardSchema = z.object({
  deck_id: uuid,
  front: z.string().trim().min(1).max(500),
  back: z.string().trim().min(1).max(1000),
});

export async function addCard(_p: ActionResult, fd: FormData): Promise<ActionResult> {
  const d = parseForm(cardSchema, fd);
  if (!d) return fail("invalid");
  const { supabase } = await requireUser();
  const profile = await getProfile();
  const { error } = await supabase.from("flashcards").insert({ ...d, due_on: todayISO(profile?.timezone) });
  if (error) {
    if (error.message?.includes("FREE_FLASHCARD_LIMIT")) return fail("flashcardLimit");
    log.error("card.add_failed", error);
    return fail();
  }
  revalidatePath(`/estudios/flashcards/${d.deck_id}`);
  return ok();
}

/** Inserta varias tarjetas (p. ej. generadas por IA y revisadas por el usuario). */
export async function addCards(deckId: string, cards: { front: string; back: string }[]): Promise<ActionResult> {
  const deck = uuid.safeParse(deckId);
  const list = z.array(cardSchema.omit({ deck_id: true })).min(1).max(50).safeParse(cards);
  if (!deck.success || !list.success) return fail("invalid");
  const { supabase } = await requireUser();
  const profile = await getProfile();
  const due_on = todayISO(profile?.timezone);
  const { error } = await supabase.from("flashcards").insert(list.data.map((c) => ({ ...c, deck_id: deck.data, due_on })));
  if (error) return fail(error.message?.includes("FREE_FLASHCARD_LIMIT") ? "flashcardLimit" : "generic");
  revalidatePath(`/estudios/flashcards/${deck.data}`);
  return ok();
}

export async function deleteCard(fd: FormData) {
  const id = uuid.safeParse(fd.get("id"));
  const deck = uuid.safeParse(fd.get("deck_id"));
  if (!id.success || !deck.success) return;
  const { supabase } = await requireUser();
  await supabase.from("flashcards").delete().eq("id", id.data);
  revalidatePath(`/estudios/flashcards/${deck.data}`);
}

export async function reviewCardAction(cardId: string, grade: Grade): Promise<ActionResult> {
  const id = uuid.safeParse(cardId);
  if (!id.success || !["again", "hard", "good", "easy"].includes(grade)) return fail("invalid");
  const { supabase } = await requireUser();
  const profile = await getProfile();
  const { data: card } = await supabase.from("flashcards").select("id, ease, interval_days, repetitions, deck_id").eq("id", id.data).single();
  if (!card) return fail("notFound");
  const next = reviewCard({ ease: Number(card.ease), interval_days: card.interval_days, repetitions: card.repetitions }, grade, todayISO(profile?.timezone));
  const [u, r] = await Promise.all([
    supabase.from("flashcards").update({
      ease: next.ease,
      interval_days: next.interval_days,
      repetitions: next.repetitions,
      due_on: next.due_on,
      last_reviewed_at: new Date().toISOString(),
    }).eq("id", card.id),
    supabase.from("card_reviews").insert({ card_id: card.id, quality: next.quality }),
  ]);
  if (u.error || r.error) return fail();
  revalidatePath(`/estudios/flashcards/${card.deck_id}`);
  return ok({ due_on: next.due_on });
}

// ───────── Plan de examen / bloques de estudio ─────────
const blocksSchema = z.object({
  assessmentId: uuid,
  blocks: z.array(z.object({ date: isoDate, minutes: z.number().int().min(5).max(480), topic: z.string().max(120).optional() })).min(1).max(60),
  source: z.enum(["plan", "ai"]).default("plan"),
  replace: z.boolean().default(true),
});

export async function saveStudyPlan(input: z.input<typeof blocksSchema>): Promise<ActionResult> {
  const p = blocksSchema.safeParse(input);
  if (!p.success) return fail("invalid");
  const { supabase } = await requireUser();
  const profile = await getProfile();
  const today = todayISO(profile?.timezone);
  const { data: exam } = await supabase.from("assessments").select("id, subject_id, due_on").eq("id", p.data.assessmentId).single();
  if (!exam) return fail("notFound");
  // Solo días entre hoy y la víspera del examen
  const blocks = p.data.blocks.filter((b) => b.date >= today && b.date < exam.due_on && b.date <= addDays(today, 120));
  if (!blocks.length) return fail("invalid");
  if (p.data.replace) {
    await supabase.from("study_blocks").delete().eq("assessment_id", exam.id).eq("done", false).gte("date", today);
  }
  const { error } = await supabase.from("study_blocks").insert(
    blocks.map((b) => ({ assessment_id: exam.id, subject_id: exam.subject_id, date: b.date, minutes: b.minutes, topic: b.topic ?? null, source: p.data.source })),
  );
  if (error) {
    log.error("plan.save_failed", error);
    return fail();
  }
  revalidateStudy();
  return ok();
}

export async function toggleStudyBlock(id: string, done: boolean) {
  if (!uuid.safeParse(id).success) return;
  const { supabase } = await requireUser();
  await supabase.from("study_blocks").update({ done }).eq("id", id);
  revalidateStudy();
}

export async function deleteStudyBlock(fd: FormData) {
  const id = uuid.safeParse(fd.get("id"));
  if (!id.success) return;
  const { supabase } = await requireUser();
  await supabase.from("study_blocks").delete().eq("id", id.data);
  revalidateStudy();
}

// ───────── Notas ─────────
const noteSchema = z.object({
  id: optUuid.optional(),
  title: z.string().trim().min(1).max(120),
  body: z.string().max(50000).default(""),
  subject_id: optUuid,
});

export async function saveNote(_p: ActionResult, fd: FormData): Promise<ActionResult> {
  const d = parseForm(noteSchema, fd);
  if (!d) return fail("invalid");
  const { supabase } = await requireUser();
  if (d.id) {
    const { error } = await supabase.from("notes").update({ title: d.title, body: d.body, subject_id: d.subject_id }).eq("id", d.id);
    if (error) return fail();
    revalidatePath("/estudios/notas");
    return ok();
  }
  const { data, error } = await supabase.from("notes").insert({ title: d.title, body: d.body, subject_id: d.subject_id }).select("id").single();
  if (error || !data) return fail();
  revalidatePath("/estudios/notas");
  redirect(`/estudios/notas/${data.id}`);
}

export async function deleteNote(fd: FormData) {
  const id = uuid.safeParse(fd.get("id"));
  if (!id.success) return;
  const { supabase } = await requireUser();
  await supabase.from("notes").delete().eq("id", id.data);
  revalidatePath("/estudios/notas");
  redirect("/estudios/notas");
}
