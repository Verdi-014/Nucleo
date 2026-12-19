import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { SignUpForm } from "@/features/auth/forms";
import { GoogleButton } from "@/features/auth/google-button";

export const metadata = { title: "Crear cuenta" };

export default async function SignUpPage() {
  const t = await getTranslations("auth");
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{t("signUp.title")}</h1>
        <p className="mt-1 text-sm text-muted">{t("signUp.subtitle")}</p>
      </div>
      <GoogleButton />
      <div className="flex items-center gap-3 text-xs text-muted">
        <span className="h-px flex-1 bg-border" />
        {t("signIn.or")}
        <span className="h-px flex-1 bg-border" />
      </div>
      <SignUpForm />
      <p className="text-sm text-muted">
        {t("signUp.haveAccount")}{" "}
        <Link href="/entrar" className="font-medium text-accent hover:underline">{t("signUp.signIn")}</Link>
      </p>
    </div>
  );
}
