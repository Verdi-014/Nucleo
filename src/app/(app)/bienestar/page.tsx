import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Activity, BookHeart, Brain, ChevronRight, Coffee, Wind } from "lucide-react";
import { Card, CardTitle } from "@/components/ui/card";
import { WeekColumns } from "@/components/charts/bars";
import { requireReadyUser } from "@/lib/auth/session";
import { lastNDays, weekdayIndex } from "@/lib/domain/dates";
import { getRecentWellness } from "@/features/bienestar/queries";
import { HighLoadBanner } from "@/features/bienestar/ui/high-load";

export async function generateMetadata() {
  const t = await getTranslations("nav");
  return { title: t("bienestar") };
}

export default async function WellnessPage() {
  const { profile } = await requireReadyUser();
  const t = await getTranslations("wellness.summary");
  const tw = await getTranslations("weekdays");
  const short = tw.raw("short") as string[];
  const long = tw.raw("long") as string[];
  const w = await getRecentWellness(profile.timezone, 7);
  const days = lastNDays(w.today, 7);
  const c = w.checkins.get(w.today);
  const h = w.health.get(w.today);
  const breaksToday = w.sessions.filter((s) => s.kind === "active_break" && s.date === w.today).length;
  const col = (f: (d: string) => number | null) => days.map((d) => ({ label: short[weekdayIndex(d)], long: long[weekdayIndex(d)], value: f(d) }));

  const links = [
    { href: "/bienestar/mental", icon: Brain, key: "mental" },
    { href: "/bienestar/fisico", icon: Activity, key: "physical" },
    { href: "/bienestar/respiracion", icon: Wind, key: "breathing" },
    { href: "/bienestar/pausas", icon: Coffee, key: "breaks" },
    { href: "/bienestar/diario", icon: BookHeart, key: "journal" },
  ] as const;

  return (
    <div className="flex flex-col gap-5">
      {w.highLoad && <HighLoadBanner />}
      <Card>
        <CardTitle>{t("today")}</CardTitle>
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-lg bg-surface-2 p-3"><dt className="text-xs text-muted">{t("checkin")}</dt><dd className="mt-1 text-sm font-medium">{c?.mood ? t("checkinValue", { mood: c.mood, energy: c.energy ?? "—", stress: c.stress ?? "—" }) : <Link href="/bienestar/mental" className="text-accent underline">{t("doCheckin")}</Link>}</dd></div>
          <div className="rounded-lg bg-surface-2 p-3"><dt className="text-xs text-muted">{t("sleep")}</dt><dd className="mt-1 text-sm font-medium">{h?.sleep_hours != null ? `${h.sleep_hours} h` : "—"}</dd></div>
          <div className="rounded-lg bg-surface-2 p-3"><dt className="text-xs text-muted">{t("water")}</dt><dd className="mt-1 text-sm font-medium">{h?.water_glasses ?? 0}</dd></div>
          <div className="rounded-lg bg-surface-2 p-3"><dt className="text-xs text-muted">{t("breaks")}</dt><dd className="mt-1 text-sm font-medium">{breaksToday}</dd></div>
        </dl>
      </Card>
      <div className="grid gap-5 md:grid-cols-2">
        <Card>
          <CardTitle>{t("sleepWeek")}</CardTitle>
          <WeekColumns label={t("sleepWeek")} format={(v) => `${v}h`} goal={profile.weekly_goals.sleepHours} days={col((d) => w.health.get(d)?.sleep_hours ?? null)} />
        </Card>
        <Card>
          <CardTitle>{t("moodWeek")}</CardTitle>
          <WeekColumns label={t("moodWeek")} format={(v) => String(v)} color="var(--color-bienestar)" days={col((d) => w.checkins.get(d)?.mood ?? null)} />
        </Card>
      </div>
      <ul className="grid gap-3 sm:grid-cols-2">
        {links.map(({ href, icon: Icon, key }) => (
          <li key={key}>
            <Link href={href} className="flex items-center gap-3 rounded-[var(--radius-card)] border border-border bg-surface p-4 hover:border-border-strong">
              <Icon className="size-5 text-bienestar" strokeWidth={1.75} aria-hidden />
              <span className="flex-1">
                <span className="block font-medium">{t(`links.${key}.title`)}</span>
                <span className="block text-sm text-muted">{t(`links.${key}.desc`)}</span>
              </span>
              <ChevronRight className="size-4 text-muted" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
