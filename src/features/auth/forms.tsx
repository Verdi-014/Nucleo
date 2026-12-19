"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { useTranslations } from "next-intl";
import { Alert } from "@/components/ui/card";
import { Checkbox, Field, Input } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { checkAge } from "@/lib/domain/age";
import {
  completeProfile,
  forgotPassword,
  resendGuardianEmail,
  resetPassword,
  signIn,
  signUp,
} from "./actions";
import type { FormState } from "./schemas";

const initial: FormState = {};

function useMsg() {
  const t = useTranslations("auth");
  const tApp = useTranslations("app");
  return (key?: string) => {
    if (!key) return null;
    if (key === "generic") return tApp("errorGeneric");
    return t.has(key) ? t(key) : t.has(`errors.${key}`) ? t(`errors.${key}`) : tApp("errorGeneric");
  };
}

function FormMessage({ state }: { state: FormState }) {
  const msg = useMsg();
  if (!state.message) return null;
  return <Alert tone={state.ok ? "success" : "error"}>{msg(state.message)}</Alert>;
}

export function SignInForm({ next }: { next?: string }) {
  const t = useTranslations("auth");
  const msg = useMsg();
  const [state, action] = useActionState(signIn, initial);
  const fe = state.fieldErrors ?? {};
  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <input type="hidden" name="next" value={next ?? ""} />
      <FormMessage state={state} />
      <Field id="email" label={t("email")} error={msg(fe.email) ?? undefined}>
        <Input id="email" name="email" type="email" autoComplete="email" required defaultValue={state.values?.email} invalid={!!fe.email} />
      </Field>
      <Field id="password" label={t("password")} error={msg(fe.password) ?? undefined}>
        <Input id="password" name="password" type="password" autoComplete="current-password" required invalid={!!fe.password} />
      </Field>
      <div className="-mt-1 text-right">
        <Link href="/recuperar" className="text-sm text-accent hover:underline">{t("signIn.forgot")}</Link>
      </div>
      <SubmitButton>{t("signIn.submit")}</SubmitButton>
    </form>
  );
}

/** Campos de edad, tutor y consentimientos (registro y completar perfil). */
function ConsentFields({ state, withName = true }: { state: FormState; withName?: boolean }) {
  const t = useTranslations("auth");
  const msg = useMsg();
  const fe = state.fieldErrors ?? {};
  const [birthdate, setBirthdate] = useState(state.values?.birthdate ?? "");
  const age = birthdate ? checkAge(birthdate) : null;
  const needsGuardian = Boolean(age?.ok && age.needsGuardian);
  const today = new Date().toISOString().slice(0, 10);

  return (
    <>
      {withName && (
        <Field id="displayName" label={t("displayName")} error={msg(fe.displayName) ?? undefined}>
          <Input id="displayName" name="displayName" autoComplete="nickname" maxLength={60} defaultValue={state.values?.displayName} />
        </Field>
      )}
      <Field id="birthdate" label={t("birthdate")} hint={t("birthdateHint")} error={msg(fe.birthdate) ?? undefined}>
        <Input
          id="birthdate"
          name="birthdate"
          type="date"
          required
          max={today}
          value={birthdate}
          onChange={(e) => setBirthdate(e.target.value)}
          invalid={!!fe.birthdate}
        />
      </Field>
      {needsGuardian && (
        <div className="flex flex-col gap-3 rounded-lg border border-border bg-accent-soft p-4">
          <p className="text-sm">{t("under14Notice")}</p>
          <Field id="guardianEmail" label={t("guardianEmail")} hint={t("guardianEmailHint")} error={msg(fe.guardianEmail) ?? undefined}>
            <Input id="guardianEmail" name="guardianEmail" type="email" required defaultValue={state.values?.guardianEmail} invalid={!!fe.guardianEmail} />
          </Field>
        </div>
      )}
      <fieldset className="flex flex-col gap-3" aria-describedby={fe.consents ? "consents-error" : undefined}>
        <legend className="sr-only">Consentimientos</legend>
        <Checkbox id="acceptTerms" name="acceptTerms" required defaultChecked={state.values?.acceptTerms === "on"}>
          {t.rich("acceptTerms", {
            terms: (c) => <Link href="/legal/terminos" target="_blank" className="text-accent underline">{c}</Link>,
            privacy: (c) => <Link href="/legal/privacidad" target="_blank" className="text-accent underline">{c}</Link>,
          })}
        </Checkbox>
        <Checkbox id="acceptHealth" name="acceptHealth" required defaultChecked={state.values?.acceptHealth === "on"}>
          {t("acceptHealth")}
        </Checkbox>
        {fe.consents && (
          <p id="consents-error" role="alert" className="text-xs text-danger">{t("consentsRequired")}</p>
        )}
      </fieldset>
    </>
  );
}

export function SignUpForm() {
  const t = useTranslations("auth");
  const msg = useMsg();
  const [state, action] = useActionState(signUp, initial);
  const fe = state.fieldErrors ?? {};
  if (state.ok) return <FormMessage state={state} />;
  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <FormMessage state={state} />
      <Field id="email" label={t("email")} error={msg(fe.email) ?? undefined}>
        <Input id="email" name="email" type="email" autoComplete="email" required defaultValue={state.values?.email} invalid={!!fe.email} />
      </Field>
      <Field id="password" label={t("password")} hint={t("passwordHint")} error={msg(fe.password) ?? undefined}>
        <Input id="password" name="password" type="password" autoComplete="new-password" required minLength={8} invalid={!!fe.password} />
      </Field>
      <ConsentFields state={state} />
      <SubmitButton>{t("signUp.submit")}</SubmitButton>
    </form>
  );
}

export function CompleteProfileForm({ hasName }: { hasName: boolean }) {
  const t = useTranslations("auth");
  const [state, action] = useActionState(completeProfile, initial);
  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <FormMessage state={state} />
      <ConsentFields state={state} withName={!hasName} />
      <SubmitButton>{t("complete.submit")}</SubmitButton>
    </form>
  );
}

export function ForgotForm() {
  const t = useTranslations("auth");
  const msg = useMsg();
  const [state, action] = useActionState(forgotPassword, initial);
  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <FormMessage state={state} />
      <Field id="email" label={t("email")} error={msg(state.fieldErrors?.email) ?? undefined}>
        <Input id="email" name="email" type="email" autoComplete="email" required invalid={!!state.fieldErrors?.email} />
      </Field>
      <SubmitButton>{t("forgot.submit")}</SubmitButton>
    </form>
  );
}

export function ResetForm() {
  const t = useTranslations("auth");
  const msg = useMsg();
  const [state, action] = useActionState(resetPassword, initial);
  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <FormMessage state={state} />
      <Field id="password" label={t("password")} hint={t("passwordHint")} error={msg(state.fieldErrors?.password) ?? undefined}>
        <Input id="password" name="password" type="password" autoComplete="new-password" required minLength={8} invalid={!!state.fieldErrors?.password} />
      </Field>
      <SubmitButton>{t("reset.submit")}</SubmitButton>
    </form>
  );
}

export function ResendGuardianForm() {
  const t = useTranslations("auth");
  const [state, action] = useActionState(async () => resendGuardianEmail(), initial);
  return (
    <form action={action} className="flex flex-col gap-3">
      <FormMessage state={state} />
      <SubmitButton variant="secondary">{t("pending.resend")}</SubmitButton>
    </form>
  );
}
