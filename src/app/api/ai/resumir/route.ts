import { runStructured } from "@/lib/ai/client";
import { aiError, fromFailure, guardAi, json } from "@/lib/ai/guard";
import { FLASHCARDS_SYSTEM, QUIZ_SYSTEM, SUMMARY_SYSTEM } from "@/lib/ai/prompts";
import { flashcardsOutput, quizOutput, summarizeInput, summaryOutput } from "@/lib/ai/schemas";
import { mockFlashcards, mockQuiz, mockSummary } from "@/lib/ai/mock";

const MAX_NOTE_CHARS = 30_000;
const LONG_NOTE = 8_000;

/** Resumen, preguntas tipo test o flashcards a partir de una nota del usuario. */
export async function POST(req: Request) {
  const g = await guardAi(req, summarizeInput);
  if (!g.ok) return g.response;
  const { data: note } = await g.supabase.from("notes").select("title, body").eq("id", g.input.noteId).maybeSingle();
  if (!note || !note.body?.trim()) return aiError("not_found");
  const text = `${note.title}\n\n${note.body}`.slice(0, MAX_NOTE_CHARS);
  const user = `<apuntes>\n${text}\n</apuntes>`;

  if (g.input.mode === "summary") {
    // Apuntes largos → modelo potente; cortos → rápido.
    const r = await runStructured({ tier: text.length > LONG_NOTE ? "smart" : "fast", system: SUMMARY_SYSTEM, user, schema: summaryOutput, mock: () => mockSummary(text) });
    if (!r.ok) return fromFailure(r.error);
    return json({ summary: r.data.summary.slice(0, 2000), keyPoints: r.data.keyPoints.slice(0, 8).map((k) => k.slice(0, 300)) });
  }
  if (g.input.mode === "quiz") {
    const r = await runStructured({ tier: "fast", system: QUIZ_SYSTEM, user, schema: quizOutput, mock: () => mockQuiz(text) });
    if (!r.ok) return fromFailure(r.error);
    const questions = r.data.questions
      .filter((q) => q.options.length >= 2 && q.answerIndex >= 0 && q.answerIndex < q.options.length)
      .slice(0, 8);
    return json({ questions });
  }
  const r = await runStructured({ tier: "fast", system: FLASHCARDS_SYSTEM, user, schema: flashcardsOutput, mock: () => mockFlashcards(text) });
  if (!r.ok) return fromFailure(r.error);
  const cards = r.data.cards
    .map((c) => ({ front: c.front.trim().slice(0, 500), back: c.back.trim().slice(0, 1000) }))
    .filter((c) => c.front && c.back)
    .slice(0, 30);
  return json({ cards });
}
