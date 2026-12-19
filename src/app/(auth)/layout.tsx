import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Logo } from "@/components/logo";

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const t = await getTranslations();
  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#main" className="skip-link">{t("app.skipToContent")}</a>
      <header className="mx-auto flex w-full max-w-md items-center gap-2 px-6 pt-10">
        <Logo />
        <span className="text-lg font-semibold tracking-tight">Núcleo</span>
      </header>
      <main id="main" className="mx-auto w-full max-w-md flex-1 px-6 py-8">
        {children}
      </main>
      <footer className="mx-auto flex w-full max-w-md flex-wrap gap-x-4 gap-y-1 px-6 pb-8 text-xs text-muted">
        <Link href="/legal/privacidad" className="hover:text-fg">{t("legal.privacy")}</Link>
        <Link href="/legal/terminos" className="hover:text-fg">{t("legal.terms")}</Link>
        <Link href="/ayuda" className="hover:text-fg">{t("legal.helpResources")}</Link>
      </footer>
    </div>
  );
}
