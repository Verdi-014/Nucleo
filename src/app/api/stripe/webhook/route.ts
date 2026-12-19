import { NextResponse } from "next/server";
import { getStripe } from "@/lib/stripe/client";
import { handleStripeEvent } from "@/lib/stripe/sync";
import { createAdminClient } from "@/lib/supabase/admin";
import { log } from "@/lib/log";

/**
 * Webhook de Stripe: verifica la firma y sincroniza `subscriptions` con la clave de servicio
 * (el usuario solo puede leer su fila; nunca escribirla).
 */
export async function POST(req: Request) {
  const stripe = getStripe();
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!stripe || !secret) return NextResponse.json({ error: "not_configured" }, { status: 503 });

  const body = await req.text();
  const signature = req.headers.get("stripe-signature");
  if (!signature) return NextResponse.json({ error: "no_signature" }, { status: 400 });
  let event;
  try {
    event = stripe.webhooks.constructEvent(body, signature, secret);
  } catch {
    log.warn("stripe.bad_signature");
    return NextResponse.json({ error: "bad_signature" }, { status: 400 });
  }

  const admin = createAdminClient();
  try {
    const result = await handleStripeEvent(event, {
      retrieveSubscription: (id) => stripe.subscriptions.retrieve(id),
      save: async (userId, row) => {
        let uid = userId;
        if (!uid) {
          const { data } = await admin.from("subscriptions").select("user_id").eq("stripe_customer_id", row.stripe_customer_id).maybeSingle();
          uid = data?.user_id ?? null;
        }
        if (!uid) throw new Error("unknown_customer");
        const { error } = await admin.from("subscriptions").upsert({ user_id: uid, ...row }, { onConflict: "user_id" });
        if (error) throw new Error("db_error");
      },
    });
    log.info("stripe.event", { type: event.type, result });
    return NextResponse.json({ received: true });
  } catch (e) {
    log.error("stripe.sync_failed", e, { type: event.type });
    // 500 → Stripe reintenta el envío
    return NextResponse.json({ error: "sync_failed" }, { status: 500 });
  }
}
