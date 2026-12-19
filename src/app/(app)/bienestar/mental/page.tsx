import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Card, CardTitle } from "@/components/ui/card";
import { requireReadyUser } from "@/lib/auth/session";
import { getRecentWellness } from "@/features/bienestar/queries";
import { CheckinForm } from "@/features/bienestar/ui/checkin-form";
import { HighLoadBanner } from "@/features/bienestar/ui/high-load";
import { AiReflection } from "@/features/ia/ai-reflection";
import { isPro } from "@/lib/auth/plan";

export const metadata = { title: "Salud mental" };

const fmt = (iso: string) => new Intl.DateTimeFormat("es-ES", { weekday: "short", day: "numeric", timeZone: "UTC" }).format(new Date(`${iso}T12:00:00Z`));

function Dot({ value, label }: { value: number | null; label: string }) {
  return (
    <td className="px-1 py-1.5 text-center">
      {value != null ? (
        <span className="inline-flex size-7 items-center justify-center rounded-full text-xs font-medium tabular-nums"
          style={{ background: `color-mix(in oklab, var(--color-bienestar) ${value * 18}%, transparent)` }} aria-label={`${label}: ${value}`}>
          {value}
        </span>
      ) : <span className="text-muted" aria-label={`${label}: —`}>·</span>}
    </td>
  );
}

export default async function MentalPage() {
  const { profile } = await requireReadyUser();
  const t = await getTranslations("wellness.mental");
  const tc = await getTranslations("checkin");
  const w = await getRecentWellness(profile.timezone, 14);
  const today = w.checkins.get(w.today) ?? null;
  const history = [...w.dates].reverse();

  return (
    <div className="flex flex-col gap-5">
      {w.highLoad && <HighLoadBanner />}
      <Card>
        <CardTitle>{t("checkinTitle")}</CardTitle>
        <p className="mb-4 text-sm text-muted">{t("checkinIntro")}</p>
        <CheckinForm values={today} />
      </Card>
      <AiReflection pro={await isPro()} consent={!!profile.ai_consent_at} hasCheckin={!!today} />
      <Card>
        <CardTitle>{t("history")}</CardTitle>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <caption className="sr-only">{t("history")}</caption>
            <thead>
              <tr className="text-xs text-muted">
                <th scope="col" className="py-1 text-left font-normal">{t("day")}</th>
                <th scope="col" className="font-normal">{tc("mood")}</th>
                <th scope="col" className="font-normal">{tc("energy")}</th>
                <th scope="col" className="font-normal">{tc("stress")}</th>
                <th scope="col" className="hidden pl-3 text-left font-normal sm:table-cell">{t("noteCol")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {history.map((d) => {
                const c = w.checkins.get(d);
                return (
                  <tr key={d}>
                    <th scope="row" className="py-1.5 text-left font-normal text-muted first-letter:uppercase">{fmt(d)}</th>
                    <Dot value={c?.mood ?? null} label={tc("mood")} />
                    <Dot value={c?.energy ?? null} label={tc("energy")} />
                    <Dot value={c?.stress ?? null} label={tc("stress")} />
                    <td className="hidden max-w-64 truncate pl-3 text-muted sm:table-cell">{c?.note ?? ""}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
      <p className="text-sm text-muted">
        {t("more")} <Link href="/bienestar/respiracion" className="text-accent underline">{t("breathe")}</Link> · <Link href="/bienestar/diario" className="text-accent underline">{t("journal")}</Link>
      </p>
    </div>
  );
}
