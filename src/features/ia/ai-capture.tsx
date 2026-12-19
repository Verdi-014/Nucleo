"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { textareaClass } from "@/components/ui/styles";
import { createTasks } from "@/features/organizacion/task-actions";
import { AiGate, AiStatus } from "./ai-gate";
import { useAi } from "./use-ai";

type T = { title: string; due_on: string | null; priority: number; estimated_min: number | null };

/** Captura inteligente: texto libre → tareas propuestas, editables antes de guardar. */
export function AiCapture({ pro, consent, onSaved }: { pro: boolean; consent: boolean; onSaved: (n: number) => void }) {
  const t = useTranslations("ai.capture");
  const [text, setText] = useState("");
  const [items, setItems] = useState<(T & { keep: boolean })[] | null>(null);
  const [error, setError] = useState(false);
  const [pending, start] = useTransition();
  const { state, run } = useAi<{ tasks: T[] }>("/api/ai/captura");


  const update = (i: number, patch: Partial<T & { keep: boolean }>) => setItems((xs) => xs!.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  const list = items ?? (state.status === "done" ? state.data.tasks.map((x) => ({ ...x, keep: true })) : null);

  return (
    <AiGate pro={pro} consent={consent}>
      <div className="flex flex-col gap-3">
        <label htmlFor="ai-capture" className="text-sm">{t("label")}</label>
        <textarea id="ai-capture" rows={3} maxLength={1000} value={text} onChange={(e) => setText(e.target.value)} placeholder={t("placeholder")} className={textareaClass} />
        <div><Button size="sm" variant="secondary" disabled={!text.trim() || state.status === "loading"} onClick={() => { setItems(null); void run({ text }); }}>{t("analyze")}</Button></div>
        <AiStatus state={state} />
        {list && (list.length ? (
          <>
            <ul className="flex flex-col gap-2">
              {list.map((x, i) => (
                <li key={i} className="grid grid-cols-[auto_1fr_9.5rem] items-center gap-2">
                  <input type="checkbox" checked={x.keep} onChange={(e) => { if (!items) setItems(list); update(i, { keep: e.target.checked }); }} aria-label={t("keep", { title: x.title })} />
                  <Input value={x.title} onChange={(e) => { if (!items) setItems(list); update(i, { title: e.target.value }); }} aria-label={t("title")} className="h-9 text-sm" />
                  <Input type="date" value={x.due_on ?? ""} onChange={(e) => { if (!items) setItems(list); update(i, { due_on: e.target.value || null }); }} aria-label={t("date")} className="h-9 px-2 text-sm" />
                  {x.priority === 3 && <span className="col-start-2 -mt-1 text-xs text-warning">{t("high")}</span>}
                </li>
              ))}
            </ul>
            <div>
              <Button size="sm" disabled={pending || error} onClick={() => start(async () => {
                const chosen = list.filter((x) => x.keep && x.title.trim()).map((x) => ({ title: x.title, due_on: x.due_on, priority: x.priority, estimated_min: x.estimated_min }));
                if (!chosen.length) return;
                const r = await createTasks(chosen);
                if (r.ok) { setText(""); setItems(null); onSaved(chosen.length); } else setError(true);
              })}>{t("save", { count: list.filter((x) => x.keep).length })}</Button>
            </div>
          </>
        ) : <p className="text-sm text-muted">{t("none")}</p>)}
        {error && <p className="text-sm text-danger" role="alert">{t("saveError")}</p>}
      </div>
    </AiGate>
  );
}
