import "server-only";
import { parseQuickCapture } from "@/lib/domain/quick-capture";

// Respuestas simuladas (AI_MOCK=1) para desarrollar y probar sin clave de API.
// Son deterministas y se marcan como ejemplo para no confundirlas con IA real.
const TAG = "[Ejemplo sin IA] ";

const sentences = (text: string) =>
  text.replace(/\s+/g, " ").split(/(?<=[.!?])\s+|\n+/).map((s) => s.trim()).filter((s) => s.length > 15);

export const mockSummary = (text: string) => {
  const s = sentences(text);
  return { summary: TAG + (s.slice(0, 3).join(" ") || text.slice(0, 200)), keyPoints: s.slice(0, 4).map((x) => x.slice(0, 120)) };
};

export const mockQuiz = (text: string) => ({
  questions: sentences(text).slice(0, 3).map((s, i) => ({
    question: `${TAG}¿Qué afirmación aparece en tus apuntes? (${i + 1})`,
    options: [s.slice(0, 120), "Ninguna de las otras", "No se menciona", "Todas son falsas"],
    answerIndex: 0,
    explanation: "Está literalmente en tus apuntes.",
  })),
});

export const mockFlashcards = (text: string) => ({
  cards: sentences(text).slice(0, 5).map((s, i) => ({ front: `${TAG}Idea ${i + 1} de tus apuntes`, back: s.slice(0, 300) })),
});

export const mockStudyPlan = (capacity: { date: string; minutes: number }[], hours: number) => {
  let left = Math.round(hours * 60);
  const blocks: { date: string; minutes: number; topic: string }[] = [];
  const per = Math.max(15, Math.ceil(left / capacity.length / 5) * 5);
  capacity.forEach((c, i) => {
    if (left <= 0) return;
    const m = Math.min(c.minutes, per, left);
    left -= m;
    blocks.push({ date: c.date, minutes: m, topic: i === capacity.length - 1 ? "Repaso ligero" : i % 2 ? "Ejercicios tipo examen" : "Repaso activo" });
  });
  return { blocks, advice: TAG + "Empieza por lo que peor llevas y deja la víspera para repasar sin agobios." };
};

export const mockCapture = (text: string, today: string) => ({
  tasks: text
    .split(/\n|;|,|\by luego\b|\badem[aá]s\b/i)
    .map((p) => p.trim())
    .filter(Boolean)
    .slice(0, 10)
    .map((p) => {
      const c = parseQuickCapture(p, today);
      return { title: c.title, due_on: c.due_on, priority: c.priority, estimated_min: null };
    }),
});

export const mockReflection = (c: { mood: number | null; energy: number | null; stress: number | null }) => {
  const low = (c.mood ?? 3) <= 2 || (c.energy ?? 3) <= 2;
  const stressed = (c.stress ?? 3) >= 4;
  return {
    crisis: false,
    reflection: TAG + (low
      ? "Hoy parece un día de poca energía, y está bien que sea así. Bajar el ritmo también es avanzar."
      : stressed
        ? "Se nota que llevas presión encima. Reconocerlo es el primer paso para repartir mejor la carga."
        : "Parece un día bastante equilibrado. Aprovecha para avanzar en lo importante sin olvidar descansar."),
    suggestions: [
      stressed ? "Haz un minuto de respiración antes de estudiar." : "Haz una pausa activa de 3 minutos a media tarde.",
      low ? "Elige solo una tarea importante para hoy." : "Bloquea 25 minutos para lo que más te cuesta.",
    ],
  };
};
