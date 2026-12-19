import { getTranslations } from "next-intl/server";
import { BottomNav, Sidebar } from "@/components/nav/app-nav";
import { ThemeSync } from "@/components/theme-sync";
import { SignOutButton } from "@/features/auth/sign-out-button";
import { requireReadyUser } from "@/lib/auth/session";
import { cn } from "@/lib/cn";
import { userToday } from "@/lib/today";
import { QuickCapture } from "@/features/organizacion/ui/quick-capture";
import { isPro } from "@/lib/auth/plan";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { profile } = await requireReadyUser();
  const t = await getTranslations("app");
  const pro = await isPro();
  return (
    <div className={cn("flex min-h-dvh", profile.reduced_motion && "reduce-motion")}>
      <a href="#main" className="skip-link">{t("skipToContent")}</a>
      <ThemeSync theme={profile.theme} />
      <Sidebar footer={<SignOutButton />} />
      <main id="main" className="pb-safe-nav min-w-0 flex-1 px-5 pt-6 md:px-10 md:pt-10">
        <div className="mx-auto w-full max-w-4xl">{children}</div>
      </main>
      <QuickCapture today={userToday(profile)} pro={pro} consent={!!profile.ai_consent_at} />
      <BottomNav />
    </div>
  );
}
