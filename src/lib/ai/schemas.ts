import { z } from "zod";

// Salidas de la IA. Sin restricciones numéricas en el esquema (se validan y recortan después).
export const summaryOutput = z.object({
  summary: z.string(),
  keyPoints: z.array(z.string()),
});
export const quizOutput = z.object({
  questions: z.array(z.object({
    question: z.string(),
    options: z.array(z.string()),
    answerIndex: z.number().int(),
    explanation: z.string(),
  })),
});
export const flashcardsOutput = z.object({
  cards: z.array(z.object({ front: z.string(), back: z.string() })),
});
export const studyPlanOutput = z.object({
  blocks: z.array(z.object({ date: z.string(), minutes: z.number().int(), topic: z.string() })),
  advice: z.string(),
});
export const captureOutput = z.object({
  tasks: z.array(z.object({
    title: z.string(),
    due_on: z.string().nullable(),
    priority: z.number().int(),
    estimated_min: z.number().int().nullable(),
  })),
});
export const reflectionOutput = z.object({
  crisis: z.boolean(),
  reflection: z.string(),
  suggestions: z.array(z.string()),
});

// Entradas de las rutas (con límites de tamaño)
const uuid = z.string().uuid();
export const summarizeInput = z.object({ noteId: uuid, mode: z.enum(["summary", "quiz", "flashcards"]) });
export const studyPlanInput = z.object({ assessmentId: uuid, hours: z.number().min(0.5).max(80), topics: z.string().trim().max(1000).optional() });
export const captureInput = z.object({ text: z.string().trim().min(1).max(1000) });
export const reflectionInput = z.object({}).strict();
