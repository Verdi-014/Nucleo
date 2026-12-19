import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Download, Trash2, Sparkles, BarChart3 } from "lucide-react";
import { Card, CardTitle, PageHeader } from "@/components/ui/card";
import { GoalsForm, PreferencesForm } from "@/features/perfil/forms";
import { SignOutButton } from "@/features/auth/sign-out-button";
import { requireReadyUser } from "@/lib/auth/session";

export const metadata = { title: "Perfil" };

export default async function ProfilePage() {
  const { user, profile } = await requireReadyUser();
  const t = await getTranslations();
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
          <CardTitle>{t("profile.account")}</CardTitle>
          <dl className="mb-4 grid gap-2 text-sm sm:grid-cols-[10rem_1fr]">
            <dt className="text-muted">{t("profile.email")}</dt>
            <dd>{user.email}</dd>
            <dt className="text-muted">{t("profile.subscription")}</dt>
            <dd>{t("profile.plan", { plan: t("profile.planFree") })}</dd>
          </dl>
          <ul className="flex flex-col divide-y divide-border border-y border-border text-sm">
            {[
              { icon: BarChart3, label: t("profile.stats"), phase: 5 },
              { icon: Sparkles, label: t("profile.subscription"), phase: 7 },
              { icon: Download, label: t("profile.exportData"), phase: 7 },
              { icon: Trash2, label: t("profile.deleteAccount"), phase: 7 },
            ].map(({ icon: Icon, label, phase }) => (
              <li key={label} className="flex items-center justify-between gap-3 py-3">
                <span className="flex items-center gap-3">
                  <Icon className="size-4 text-muted" strokeWidth={1.75} aria-hidden />
                  {label}
                </span>
                <span className="text-xs text-muted">{t("app.comingSoon", { phase })}</span>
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
