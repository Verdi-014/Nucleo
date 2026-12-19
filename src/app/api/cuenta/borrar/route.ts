import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getStripe } from "@/lib/stripe/client";
import { publicEnv } from "@/lib/env";
import { log } from "@/lib/log";

/**
 * Borra la cuenta y todos sus datos (derecho de supresión, RGPD art. 17).
 * Primero elimina el cliente en Stripe (cancela la suscripción) y después el usuario:
 * el resto de tablas se borra en cascada.
 */
export async function POST(req: Request) {
  const user = await getUser();
  if (!user) return NextResponse.redirect(`${publicEnv.siteUrl}/entrar`, 303);
  const fd = await req.formData();
  if (String(fd.get("confirm") ?? "").trim().toUpperCase() !== "BORRAR") {
    return NextResponse.redirect(`${publicEnv.siteUrl}/perfil/datos?error=confirmar`, 303);
  }
  const admin = createAdminClient();
  const { data: sub } = await admin.from("subscriptions").select("stripe_customer_id").eq("user_id", user.id).maybeSingle();
  const stripe = getStripe();
  if (sub?.stripe_customer_id) {
    if (!stripe) return NextResponse.redirect(`${publicEnv.siteUrl}/perfil/datos?error=pago`, 303);
    try {
      await stripe.customers.del(sub.stripe_customer_id);
    } catch (e) {
      // Si el cliente ya no existe en Stripe se puede continuar; otro error detiene el borrado.
      const code = (e as { code?: string })?.code;
      if (code !== "resource_missing") {
        log.error("account.stripe_delete_failed", e);
        return NextResponse.redirect(`${publicEnv.siteUrl}/perfil/datos?error=pago`, 303);
      }
    }
  }
  const { error } = await admin.auth.admin.deleteUser(user.id);
  if (error) {
    log.error("account.delete_failed", error);
    return NextResponse.redirect(`${publicEnv.siteUrl}/perfil/datos?error=borrar`, 303);
  }
  await (await createClient()).auth.signOut();
  log.info("account.deleted");
  return NextResponse.redirect(`${publicEnv.siteUrl}/entrar?cuenta=borrada`, 303);
}
