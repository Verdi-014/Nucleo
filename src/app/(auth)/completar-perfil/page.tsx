import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { CompleteProfileForm } from "@/features/auth/forms";
import { getProfile, getUser } from "@/lib/auth/session";
import { SignOutButton } from "@/features/auth/sign-out-button";

export const metadata = { title: "Completa tu perfil" };

export default async function CompleteProfilePage() {
  if (!(await getUser())) redirect("/entrar");
  const profile = await getProfile();
  if (profile?.birthdate && profile.terms_accepted_at && profile.health_data_consent_at) redirect("/inicio");
  const t = await getTranslations("auth.complete");
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
        <p className="mt-1 text-sm text-muted">{t("subtitle")}</p>
      </div>
      <CompleteProfileForm hasName={Boolean(profile?.display_name)} />
      <SignOutButton />
    </div>
  );
}
