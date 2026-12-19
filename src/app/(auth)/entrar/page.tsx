import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { SignInForm } from "@/features/auth/forms";
import { GoogleButton } from "@/features/auth/google-button";
import { Alert } from "@/components/ui/card";

export const metadata = { title: "Entrar" };

export default async function SignInPage({ searchParams }: PageProps<"/entrar">) {
  const t = await getTranslations("auth");
  const sp = await searchParams;
  const next = typeof sp.next === "string" ? sp.next : undefined;
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{t("signIn.title")}</h1>
        <p className="mt-1 text-sm text-muted">{t("signIn.subtitle")}</p>
      </div>
      {sp.error === "auth" && <Alert tone="error">{t("reset.expired")}</Alert>}
      {sp.cuenta === "borrada" && <Alert tone="success">{t("accountDeleted")}</Alert>}
      <GoogleButton next={next} />
      <div className="flex items-center gap-3 text-xs text-muted">
        <span className="h-px flex-1 bg-border" />
        {t("signIn.or")}
        <span className="h-px flex-1 bg-border" />
      </div>
      <SignInForm next={next} />
      <p className="text-sm text-muted">
        {t("signIn.noAccount")}{" "}
        <Link href="/registro" className="font-medium text-accent hover:underline">{t("signIn.createOne")}</Link>
      </p>
    </div>
  );
}
