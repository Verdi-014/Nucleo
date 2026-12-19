import "server-only";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

/** ¿Tiene el usuario el plan Pro activo? (consulta la función SQL is_pro) */
export const isPro = cache(async (): Promise<boolean> => {
  const supabase = await createClient();
  const { data } = await supabase.rpc("is_pro");
  return Boolean(data);
});

export const FREE_FLASHCARD_LIMIT = Number(process.env.FREE_FLASHCARD_LIMIT ?? 100);
