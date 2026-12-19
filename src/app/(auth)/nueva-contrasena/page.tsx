import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { ResetForm } from "@/features/auth/forms";
import { getUser } from "@/lib/auth/session";

export const metadata = { title: "Nueva contraseña" };

export default async function ResetPage() {
  // Solo se llega aquí con la sesión temporal que crea el enlace de recuperación.
  if (!(await getUser())) redirect("/entrar?error=auth");
  const t = await getTranslations("auth");
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold tracking-tight">{t("reset.title")}</h1>
      <ResetForm />
    </div>
  );
}
