import { NextResponse } from "next/server";
import { z } from "zod";
import { getProfile, getUser, isReady } from "@/lib/auth/session";
import { getStripe, PRICES } from "@/lib/stripe/client";
import { createAdminClient } from "@/lib/supabase/admin";
import { publicEnv } from "@/lib/env";
import { log } from "@/lib/log";

const back = (q: string) => NextResponse.redirect(`${publicEnv.siteUrl}/perfil/suscripcion?estado=${q}`, 303);

/** Crea una sesión de Stripe Checkout para el plan elegido y redirige a ella. */
export async function POST(req: Request) {
  const user = await getUser();
  if (!user) return NextResponse.redirect(`${publicEnv.siteUrl}/entrar`, 303);
  if (!isReady(await getProfile())) return back("error");
  const stripe = getStripe();
  const plan = z.enum(["monthly", "yearly"]).safeParse((await req.formData()).get("plan"));
  if (!stripe || !plan.success || !PRICES[plan.data]) return back("no-configurado");

  const admin = createAdminClient();
  const { data: sub } = await admin.from("subscriptions").select("stripe_customer_id, status").eq("user_id", user.id).maybeSingle();
  if (sub && ["active", "trialing", "past_due"].includes(sub.status)) return back("ya-pro");
  try {
    let customer = sub?.stripe_customer_id ?? null;
    if (!customer) {
      // Solo el email y el id interno: mínimo de datos.
      const c = await stripe.customers.create({ email: user.email, metadata: { userId: user.id } });
      customer = c.id;
      await admin.from("subscriptions").upsert({ user_id: user.id, stripe_customer_id: customer, status: "inactive" }, { onConflict: "user_id" });
    }
    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      customer,
      client_reference_id: user.id,
      line_items: [{ price: PRICES[plan.data], quantity: 1 }],
      subscription_data: { metadata: { userId: user.id } },
      allow_promotion_codes: true,
      locale: "es",
      success_url: `${publicEnv.siteUrl}/perfil/suscripcion?estado=ok`,
      cancel_url: `${publicEnv.siteUrl}/perfil/suscripcion?estado=cancelado`,
    });
    return NextResponse.redirect(session.url!, 303);
  } catch (e) {
    log.error("stripe.checkout_failed", e);
    return back("error");
  }
}
