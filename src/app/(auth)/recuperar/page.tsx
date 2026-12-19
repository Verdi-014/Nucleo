import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { ForgotForm } from "@/features/auth/forms";

export const metadata = { title: "Recuperar contraseña" };

export default async function ForgotPage() {
  const t = await getTranslations();
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{t("auth.forgot.title")}</h1>
        <p className="mt-1 text-sm text-muted">{t("auth.forgot.subtitle")}</p>
      </div>
      <ForgotForm />
      <Link href="/entrar" className="text-sm text-accent hover:underline">{t("app.back")}</Link>
    </div>
  );
}
