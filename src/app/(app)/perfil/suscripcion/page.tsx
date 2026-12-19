import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Check } from "lucide-react";
import { Alert, Card, CardTitle, PageHeader } from "@/components/ui/card";
import { buttonClass } from "@/components/ui/button";
import { requireReadyUser } from "@/lib/auth/session";
import { isPro } from "@/lib/auth/plan";
import { createClient } from "@/lib/supabase/server";
import { DISPLAY_PRICES, PRICES, getStripe } from "@/lib/stripe/client";
import { FREE_FLASHCARD_LIMIT } from "@/lib/auth/plan";

export const metadata = { title: "Suscripción" };
const STATES = ["ok", "cancelado", "error", "no-configurado", "ya-pro"] as const;

export default async function SubscriptionPage({ searchParams }: PageProps<"/perfil/suscripcion">) {
  await requireReadyUser();
  const sp = await searchParams;
  const t = await getTranslations("billing");
  const state = STATES.find((s) => s === sp.estado);
  const supabase = await createClient();
  const [pro, { data: sub }] = await Promise.all([
    isPro(),
    supabase.from("subscriptions").select("status, current_period_end, cancel_at_period_end, stripe_customer_id").maybeSingle(),
  ]);
  const configured = Boolean(getStripe() && PRICES.monthly && PRICES.yearly);
  const end = sub?.current_period_end ? new Intl.DateTimeFormat("es-ES", { dateStyle: "long" }).format(new Date(sub.current_period_end)) : null;
  const eur = (n: number) => new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR", maximumFractionDigits: n % 1 ? 2 : 0 }).format(n);
  const withLimit = (list: string[]) => list.map((f) => f.replace("{limit}", String(FREE_FLASHCARD_LIMIT)));
  const free = withLimit(t.raw("free.features") as string[]);
  const proFeatures = withLimit(t.raw("pro.features") as string[]);

  return (
    <>
      <PageHeader title={t("title")} action={<Link href="/perfil" className="text-sm text-accent hover:underline">{t("back")}</Link>} />
      <div className="flex flex-col gap-5">
        {state && <Alert tone={state === "ok" ? "success" : state === "cancelado" ? "info" : "warning"}>{t(`state.${state}`)}</Alert>}
        <Card>
          <CardTitle>{t("current")}</CardTitle>
          {pro ? (
            <div className="flex flex-col gap-3 text-sm">
              <p><span className="font-medium">{t("pro.name")}</span> · {sub?.cancel_at_period_end ? t("endsOn", { date: end ?? "" }) : t("renewsOn", { date: end ?? "" })}</p>
              <form action="/api/stripe/portal" method="post"><button className={buttonClass("secondary")}>{t("manage")}</button></form>
            </div>
          ) : <p className="text-sm">{t("free.name")}{sub?.status === "past_due" ? ` · ${t("pastDue")}` : ""}</p>}
        </Card>
        <div className="grid gap-5 md:grid-cols-2">
          <Card>
            <CardTitle>{t("free.name")}</CardTitle>
            <p className="mb-3 text-2xl font-semibold">{eur(0)}</p>
            <ul className="flex flex-col gap-2 text-sm">{free.map((f) => <li key={f} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />{f}</li>)}</ul>
          </Card>
          <Card className="border-accent">
            <CardTitle>{t("pro.name")}</CardTitle>
            <p className="mb-3 text-2xl font-semibold">{t("pro.price", { monthly: eur(DISPLAY_PRICES.monthly), yearly: eur(DISPLAY_PRICES.yearly) })}</p>
            <ul className="mb-5 flex flex-col gap-2 text-sm">{proFeatures.map((f) => <li key={f} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />{f}</li>)}</ul>
            {!pro && (configured ? (
              <div className="flex flex-wrap gap-2">
                <form action="/api/stripe/checkout" method="post"><input type="hidden" name="plan" value="monthly" /><button className={buttonClass("primary")}>{t("subscribeMonthly", { price: eur(DISPLAY_PRICES.monthly) })}</button></form>
                <form action="/api/stripe/checkout" method="post"><input type="hidden" name="plan" value="yearly" /><button className={buttonClass("secondary")}>{t("subscribeYearly", { price: eur(DISPLAY_PRICES.yearly) })}</button></form>
              </div>
            ) : <p className="text-sm text-muted">{t("notConfigured")}</p>)}
          </Card>
        </div>
        <p className="text-xs text-muted">{t("legal")} <Link href="/legal/terminos" className="text-accent underline">{t("terms")}</Link></p>
      </div>
    </>
  );
}
