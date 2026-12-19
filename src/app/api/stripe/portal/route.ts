import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth/session";
import { getStripe } from "@/lib/stripe/client";
import { createAdminClient } from "@/lib/supabase/admin";
import { publicEnv } from "@/lib/env";
import { log } from "@/lib/log";

/** Abre el portal de cliente de Stripe (cambiar plan, método de pago, cancelar, facturas). */
export async function POST() {
  const user = await getUser();
  if (!user) return NextResponse.redirect(`${publicEnv.siteUrl}/entrar`, 303);
  const stripe = getStripe();
  const { data } = await createAdminClient().from("subscriptions").select("stripe_customer_id").eq("user_id", user.id).maybeSingle();
  if (!stripe || !data?.stripe_customer_id) return NextResponse.redirect(`${publicEnv.siteUrl}/perfil/suscripcion?estado=no-configurado`, 303);
  try {
    const s = await stripe.billingPortal.sessions.create({ customer: data.stripe_customer_id, return_url: `${publicEnv.siteUrl}/perfil/suscripcion`, locale: "es" });
    return NextResponse.redirect(s.url, 303);
  } catch (e) {
    log.error("stripe.portal_failed", e);
    return NextResponse.redirect(`${publicEnv.siteUrl}/perfil/suscripcion?estado=error`, 303);
  }
}
