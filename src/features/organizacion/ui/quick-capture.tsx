"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Plus, X } from "lucide-react";
import { ActionForm } from "@/components/ui/action-form";
import { Input } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { parseQuickCapture } from "@/lib/domain/quick-capture";
import { quickCapture } from "../task-actions";
import { AiCapture } from "@/features/ia/ai-capture";
import { cn } from "@/lib/cn";

const fmt = (iso: string) =>
  new Intl.DateTimeFormat("es-ES", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(`${iso}T12:00:00Z`));

/** Botón flotante + diálogo de captura rápida. Atajo: Ctrl/⌘ + K. */
export function QuickCapture({ today, pro, consent }: { today: string; pro: boolean; consent: boolean }) {
  const t = useTranslations("org.capture");
  const ref = useRef<HTMLDialogElement>(null);
  const [text, setText] = useState("");
  const [last, setLast] = useState<string | null>(null);
  const [mode, setMode] = useState<"quick" | "ai">("quick");
  const parsed = text.trim() ? parseQuickCapture(text, today) : null;

  const open = () => {
    setLast(null);
    ref.current?.showModal();
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (ref.current?.open) ref.current.close();
        else open();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <>
      <button
        type="button"
        onClick={open}
        className="fixed right-4 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-30 flex size-14 items-center justify-center rounded-full bg-accent text-accent-fg shadow-lg shadow-black/10 hover:opacity-90 md:right-8 md:bottom-8"
        aria-label={t("open")}
        aria-keyshortcuts="Control+K Meta+K"
        title={`${t("open")} (Ctrl/⌘ K)`}
      >
        <Plus className="size-6" strokeWidth={2} aria-hidden />
      </button>
      <dialog
        ref={ref}
        aria-labelledby="qc-title"
        className="m-auto w-[min(32rem,calc(100vw-2rem))] rounded-[var(--radius-card)] border border-border bg-surface p-0 text-fg backdrop:bg-black/30"
        onClose={() => setText("")}
      >
        <div className="flex flex-col gap-3 p-5">
          <div className="flex items-center justify-between">
            <h2 id="qc-title" className="font-semibold">{t("title")}</h2>
            <button type="button" onClick={() => ref.current?.close()} className="rounded p-1 text-muted hover:text-fg" aria-label={t("close")}>
              <X className="size-4" aria-hidden />
            </button>
          </div>
          <div role="tablist" aria-label={t("modes")} className="flex gap-1 rounded-lg bg-surface-2 p-1 text-sm">
            {(["quick", "ai"] as const).map((m) => (
              <button key={m} type="button" role="tab" aria-selected={mode === m} onClick={() => setMode(m)}
                className={cn("flex-1 rounded-md px-3 py-1.5", mode === m ? "bg-surface font-medium shadow-sm" : "text-muted")}>
                {t(`mode.${m}`)}
              </button>
            ))}
          </div>
          {mode === "ai" ? (
            <>
              <AiCapture pro={pro} consent={consent} onSaved={(n) => setLast(t("savedMany", { count: n }))} />
              {last && <p className="text-sm text-success" role="status">{last}</p>}
            </>
          ) : (
          <ActionForm
            action={quickCapture}
            resetOnSuccess
            showSaved={false}
            onSuccess={(r) => {
              const d = r.data as { title: string } | undefined;
              setLast(d?.title ?? null);
              setText("");
            }}
            className="flex flex-col gap-3"
          >
            <label htmlFor="qc-text" className="sr-only">{t("label")}</label>
            <Input id="qc-text" name="text" autoFocus required maxLength={200} autoComplete="off" value={text}
              onChange={(e) => { setText(e.target.value); setLast(null); }} placeholder={t("placeholder")} aria-describedby="qc-hint qc-preview" />
            <p id="qc-hint" className="text-xs text-muted">{t("hint")}</p>
            <p id="qc-preview" className="min-h-5 text-sm" aria-live="polite">
              {parsed && (
                <>
                  <span className="font-medium">{parsed.title}</span>
                  {" · "}
                  {parsed.due_on ? fmt(parsed.due_on) : t("toInbox")}
                  {parsed.priority === 3 && ` · ${t("urgent")}`}
                </>
              )}
              {!parsed && last && <span className="text-success">{t("added", { title: last })}</span>}
            </p>
            <div className="flex justify-end"><SubmitButton>{t("add")}</SubmitButton></div>
          </ActionForm>
          )}
        </div>
      </dialog>
    </>
  );
}
