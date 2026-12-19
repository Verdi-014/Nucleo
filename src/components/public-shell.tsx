import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Logo } from "@/components/logo";

/** Envoltorio para páginas públicas (ayuda, legales). */
export async function PublicShell({ children }: { children: React.ReactNode }) {
  const t = await getTranslations();
  return (
    <div className="min-h-dvh">
      <a href="#main" className="skip-link">{t("app.skipToContent")}</a>
      <header className="mx-auto flex max-w-2xl items-center justify-between px-6 pt-8">
        <Link href="/inicio" className="flex items-center gap-2">
          <Logo />
          <span className="text-lg font-semibold tracking-tight">Núcleo</span>
        </Link>
        <Link href="/inicio" className="text-sm text-accent hover:underline">{t("app.back")}</Link>
      </header>
      <main id="main" className="mx-auto max-w-2xl px-6 py-8">{children}</main>
    </div>
  );
}
