"use client";

import { cn } from "@/lib/cn";

import { createContext, useContext, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from "react";

/** El Field informa al control de qué texto de ayuda/error lo describe. */
const DescribedBy = createContext<string | undefined>(undefined);

export const inputClass =
  "w-full h-11 rounded-lg border border-border-strong bg-surface px-3 text-[15px] text-fg placeholder:text-muted focus-visible:outline-2 focus-visible:outline-accent aria-[invalid=true]:border-danger";

export function Field({
  label,
  hint,
  error,
  id,
  children,
  className,
}: {
  label: ReactNode;
  hint?: ReactNode;
  error?: string;
  id: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <DescribedBy value={error ? `${id}-error` : hint ? `${id}-hint` : undefined}>{children}</DescribedBy>
      {hint && !error && (
        <p id={`${id}-hint`} className="text-xs text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="text-xs text-danger" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

export function Input({
  className,
  invalid,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }) {
  const describedBy = useContext(DescribedBy);
  return (
    <input
      className={cn(inputClass, className)}
      aria-invalid={invalid || undefined}
      aria-describedby={describedBy}
      {...props}
    />
  );
}

export function Select({ className, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  const describedBy = useContext(DescribedBy);
  return <select className={cn(inputClass, "pr-8", className)} aria-describedby={describedBy} {...props} />;
}

export function Checkbox({
  id,
  name,
  children,
  defaultChecked,
  required,
}: {
  id: string;
  name: string;
  children: ReactNode;
  defaultChecked?: boolean;
  required?: boolean;
}) {
  return (
    <div className="flex items-start gap-3">
      <input
        id={id}
        name={name}
        type="checkbox"
        defaultChecked={defaultChecked}
        required={required}
        className="mt-0.5 size-5 shrink-0 accent-[var(--accent)]"
      />
      <label htmlFor={id} className="text-sm leading-relaxed">
        {children}
      </label>
    </div>
  );
}
