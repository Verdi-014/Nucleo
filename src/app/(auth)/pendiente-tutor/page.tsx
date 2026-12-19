import Link from "next/link";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { MailCheck } from "lucide-react";
import { ResendGuardianForm } from "@/features/auth/forms";
import { getProfile, getUser } from "@/lib/auth/session";
import { SignOutButton } from "@/features/auth/sign-out-button";
import { buttonClass } from "@/components/ui/button";

export const metadata = { title: "Esperando permiso" };

function maskEmail(email: string) {
  const [user, domain] = email.split("@");
  return `${user.slice(0, 2)}${"•".repeat(Math.max(1, user.length - 2))}@${domain}`;
}

export default async function PendingGuardianPage() {
  if (!(await getUser())) redirect("/entrar");
  const profile = await getProfile();
  if (!profile || profile.consent_status !== "pending") redirect("/inicio");
  const t = await getTranslations("auth.pending");
  return (
    <div className="flex flex-col gap-6">
      <MailCheck className="size-10 text-accent" strokeWidth={1.5} aria-hidden />
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
        <p className="mt-2 text-sm text-muted">{t("body", { email: maskEmail(profile.guardian_email ?? "") })}</p>
      </div>
      <Link href="/inicio" className={buttonClass("primary")}>{t("check")}</Link>
      <ResendGuardianForm />
      <SignOutButton />
    </div>
  );
}
