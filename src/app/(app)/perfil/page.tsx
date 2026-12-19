import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Download, Trash2, Sparkles, BarChart3, ChevronRight } from "lucide-react";
import { Card, CardTitle, PageHeader } from "@/components/ui/card";
import { GoalsForm, PreferencesForm } from "@/features/perfil/forms";
import { SignOutButton } from "@/features/auth/sign-out-button";
import { AiConsentToggle } from "@/features/perfil/ai-consent";
import { requireReadyUser } from "@/lib/auth/session";
import { isPro } from "@/lib/auth/plan";

export const metadata = { title: "Perfil" };

export default async function ProfilePage() {
  const { user, profile } = await requireReadyUser();
  const t = await getTranslations();
  const pro = await isPro();
  return (
    <>
      <PageHeader title={t("profile.title")} subtitle={user.email ?? undefined} />
      <div className="flex flex-col gap-5">
        <Card>
          <CardTitle>{t("profile.preferences")}</CardTitle>
          <PreferencesForm profile={profile} />
        </Card>
        <Card>
          <CardTitle>{t("profile.goals")}</CardTitle>
          <GoalsForm profile={profile} />
        </Card>
        <Card>
          <CardTitle>{t("ai.consent.title")}</CardTitle>
          <AiConsentToggle consent={!!profile.ai_consent_at} />
        </Card>
        <Link href="/perfil/estadisticas" className="flex items-center gap-3 rounded-[var(--radius-card)] border border-border bg-surface p-5 hover:border-border-strong">
          <BarChart3 className="size-5 text-perfil" strokeWidth={1.75} aria-hidden />
          <span className="flex-1 font-medium">{t("profile.stats")}</span>
          <ChevronRight className="size-4 text-muted" aria-hidden />
        </Link>
        <Card>
          <CardTitle>{t("profile.account")}</CardTitle>
          <dl className="mb-4 grid gap-2 text-sm sm:grid-cols-[10rem_1fr]">
            <dt className="text-muted">{t("profile.email")}</dt>
            <dd>{user.email}</dd>
            <dt className="text-muted">{t("profile.subscription")}</dt>
            <dd>{t("profile.plan", { plan: pro ? t("profile.planPro") : t("profile.planFree") })}</dd>
          </dl>
          <ul className="flex flex-col divide-y divide-border border-y border-border text-sm">
            {[
              { href: "/perfil/suscripcion", icon: Sparkles, label: t("profile.subscription") },
              { href: "/perfil/datos", icon: Download, label: t("profile.exportData") },
              { href: "/perfil/datos", icon: Trash2, label: t("profile.deleteAccount") },
            ].map(({ href, icon: Icon, label }) => (
              <li key={label}>
                <Link href={href} className="flex items-center gap-3 py-3 hover:text-accent">
                  <Icon className="size-4 text-muted" strokeWidth={1.75} aria-hidden />
                  <span className="flex-1">{label}</span>
                  <ChevronRight className="size-4 text-muted" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex flex-wrap items-center gap-4 text-sm">
            <Link href="/legal/privacidad" className="text-accent hover:underline">{t("legal.privacy")}</Link>
            <Link href="/legal/terminos" className="text-accent hover:underline">{t("legal.terms")}</Link>
            <SignOutButton className="ml-auto md:hidden" />
          </div>
        </Card>
      </div>
    </>
  );
}
