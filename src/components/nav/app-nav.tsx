"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { LifeBuoy } from "lucide-react";
import { cn } from "@/lib/cn";
import { Logo } from "@/components/logo";
import { NAV_ITEMS } from "./nav-items";

function useActive() {
  const path = usePathname();
  return (href: string) => path === href || path.startsWith(`${href}/`);
}

/** Barra lateral (escritorio, md+) */
export function Sidebar({ footer }: { footer?: React.ReactNode }) {
  const t = useTranslations("nav");
  const isActive = useActive();
  return (
    <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r border-border px-4 py-6 md:flex">
      <Link href="/inicio" className="mb-8 flex items-center gap-2 px-2">
        <Logo />
        <span className="text-lg font-semibold tracking-tight">Núcleo</span>
      </Link>
      <nav aria-label={t("main")} className="flex flex-col gap-1">
        {NAV_ITEMS.map(({ href, key, icon: Icon }) => {
          const active = isActive(href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex h-10 items-center gap-3 rounded-lg px-3 text-[15px] transition-colors",
                active ? "bg-accent-soft font-medium text-fg" : "text-muted hover:bg-surface-2 hover:text-fg",
              )}
            >
              <Icon className={cn("size-[18px]", active && "text-accent")} strokeWidth={1.75} aria-hidden />
              {t(key)}
            </Link>
          );
        })}
      </nav>
      <div className="mt-auto flex flex-col gap-1">
        <Link href="/ayuda" className="flex h-9 items-center gap-3 rounded-lg px-3 text-sm text-muted hover:bg-surface-2 hover:text-fg">
          <LifeBuoy className="size-4" strokeWidth={1.75} aria-hidden />
          {t("help")}
        </Link>
        {footer}
      </div>
    </aside>
  );
}

/** Barra inferior de 5 pestañas (móvil) */
export function BottomNav() {
  const t = useTranslations("nav");
  const isActive = useActive();
  return (
    <nav
      aria-label={t("main")}
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
    >
      <ul className="grid grid-cols-5">
        {NAV_ITEMS.map(({ href, key, icon: Icon }) => {
          const active = isActive(href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-16 flex-col items-center justify-center gap-1 text-[11px]",
                  active ? "font-medium text-accent" : "text-muted",
                )}
              >
                <Icon className="size-[22px]" strokeWidth={1.75} aria-hidden />
                {t(key)}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
