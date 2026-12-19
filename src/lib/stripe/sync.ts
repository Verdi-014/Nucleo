import type Stripe from "stripe";

export type SubscriptionRow = {
  stripe_customer_id: string;
  stripe_subscription_id: string;
  status: string;
  price_id: string | null;
  current_period_end: string | null;
  cancel_at_period_end: boolean;
};

const id = (x: string | { id: string } | null | undefined) => (typeof x === "string" ? x : x?.id ?? null);

/** Fila de `subscriptions` a partir de una suscripción de Stripe (el periodo está en los items). */
export function subscriptionRow(sub: Stripe.Subscription): SubscriptionRow {
  const item = sub.items?.data?.[0];
  const end = item?.current_period_end ?? null;
  return {
    stripe_customer_id: id(sub.customer)!,
    stripe_subscription_id: sub.id,
    status: sub.status,
    price_id: item?.price?.id ?? null,
    current_period_end: end ? new Date(end * 1000).toISOString() : null,
    cancel_at_period_end: Boolean(sub.cancel_at_period_end),
  };
}

export type SyncDeps = {
  retrieveSubscription: (id: string) => Promise<Stripe.Subscription>;
  /** Guarda la fila. userId puede faltar: entonces se localiza por stripe_customer_id. */
  save: (userId: string | null, row: SubscriptionRow) => Promise<void>;
};

export const HANDLED_EVENTS = [
  "checkout.session.completed",
  "customer.subscription.created",
  "customer.subscription.updated",
  "customer.subscription.deleted",
] as const;

/**
 * Procesa un evento ya verificado. Idempotente y a prueba de desorden: no confía en la copia del evento
 * (Stripe no garantiza el orden de entrega) sino que recupera la suscripción y guarda su estado actual.
 */
export async function handleStripeEvent(event: Stripe.Event, deps: SyncDeps): Promise<"synced" | "ignored"> {
  switch (event.type) {
    case "checkout.session.completed": {
      const s = event.data.object as Stripe.Checkout.Session;
      if (s.mode !== "subscription" || !s.subscription) return "ignored";
      const sub = await deps.retrieveSubscription(id(s.subscription)!);
      await deps.save(s.client_reference_id ?? sub.metadata?.userId ?? null, subscriptionRow(sub));
      return "synced";
    }
    case "customer.subscription.created":
    case "customer.subscription.updated":
    case "customer.subscription.deleted": {
      const fromEvent = event.data.object as Stripe.Subscription;
      const sub = await deps.retrieveSubscription(fromEvent.id);
      await deps.save(sub.metadata?.userId ?? fromEvent.metadata?.userId ?? null, subscriptionRow(sub));
      return "synced";
    }
    default:
      return "ignored";
  }
}
