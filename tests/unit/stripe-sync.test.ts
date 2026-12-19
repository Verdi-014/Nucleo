import Stripe from "stripe";
import { describe, expect, it, vi } from "vitest";
import { handleStripeEvent, subscriptionRow, type SyncDeps } from "@/lib/stripe/sync";

const END = 1_800_000_000;

function sub(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    id: "sub_1",
    object: "subscription",
    customer: "cus_1",
    status: "active",
    cancel_at_period_end: false,
    metadata: { userId: "user-a" },
    items: { data: [{ current_period_end: END, price: { id: "price_m" } }] },
    ...overrides,
  } as unknown as Stripe.Subscription;
}

function event(type: string, object: unknown) {
  return { id: "evt_1", type, data: { object } } as unknown as Stripe.Event;
}

function deps(s = sub()) {
  const save = vi.fn<SyncDeps["save"]>(async () => {});
  const retrieveSubscription = vi.fn<SyncDeps["retrieveSubscription"]>(async () => s);
  return { save, retrieveSubscription };
}

describe("subscriptionRow", () => {
  it("toma el periodo y el precio del primer item", () => {
    expect(subscriptionRow(sub())).toEqual({
      stripe_customer_id: "cus_1",
      stripe_subscription_id: "sub_1",
      status: "active",
      price_id: "price_m",
      current_period_end: new Date(END * 1000).toISOString(),
      cancel_at_period_end: false,
    });
  });

  it("acepta el cliente expandido y la ausencia de items", () => {
    const row = subscriptionRow(sub({ customer: { id: "cus_x" }, items: { data: [] }, cancel_at_period_end: true }));
    expect(row.stripe_customer_id).toBe("cus_x");
    expect(row.price_id).toBeNull();
    expect(row.current_period_end).toBeNull();
    expect(row.cancel_at_period_end).toBe(true);
  });
});

describe("handleStripeEvent", () => {
  it("checkout completado: recupera la suscripción y usa client_reference_id", async () => {
    const d = deps();
    const r = await handleStripeEvent(
      event("checkout.session.completed", { mode: "subscription", subscription: "sub_1", client_reference_id: "user-b" }),
      d,
    );
    expect(r).toBe("synced");
    expect(d.retrieveSubscription).toHaveBeenCalledWith("sub_1");
    expect(d.save).toHaveBeenCalledWith("user-b", expect.objectContaining({ status: "active" }));
  });

  it("checkout completado sin referencia: cae en metadata.userId", async () => {
    const d = deps();
    await handleStripeEvent(event("checkout.session.completed", { mode: "subscription", subscription: { id: "sub_1" } }), d);
    expect(d.save).toHaveBeenCalledWith("user-a", expect.anything());
  });

  it("ignora checkouts que no son de suscripción", async () => {
    const d = deps();
    expect(await handleStripeEvent(event("checkout.session.completed", { mode: "payment" }), d)).toBe("ignored");
    expect(d.save).not.toHaveBeenCalled();
  });

  it.each(["customer.subscription.created", "customer.subscription.updated", "customer.subscription.deleted"])(
    "%s guarda el estado actual recuperado de Stripe (no la copia del evento)",
    async (type) => {
      const current = sub({ status: "canceled" });
      const d = deps(current);
      // El evento puede llegar tarde con un estado viejo
      expect(await handleStripeEvent(event(type, sub({ status: "active" })), d)).toBe("synced");
      expect(d.retrieveSubscription).toHaveBeenCalledWith("sub_1");
      expect(d.save).toHaveBeenCalledWith("user-a", subscriptionRow(current));
    },
  );

  it("sin userId en metadata pasa null (se resuelve por cliente)", async () => {
    const d = deps(sub({ metadata: {} }));
    await handleStripeEvent(event("customer.subscription.updated", sub({ metadata: {} })), d);
    expect(d.save).toHaveBeenCalledWith(null, expect.anything());
  });

  it("ignora otros eventos", async () => {
    const d = deps();
    expect(await handleStripeEvent(event("invoice.paid", {}), d)).toBe("ignored");
    expect(d.save).not.toHaveBeenCalled();
  });
});

describe("firma del webhook", () => {
  const stripe = new Stripe("sk_test_dummy");
  const secret = "whsec_test_secret";
  const payload = JSON.stringify({ id: "evt_1", object: "event", type: "customer.subscription.updated", data: { object: {} } });

  it("acepta una firma válida", () => {
    const header = stripe.webhooks.generateTestHeaderString({ payload, secret });
    const ev = stripe.webhooks.constructEvent(payload, header, secret);
    expect(ev.type).toBe("customer.subscription.updated");
  });

  it("rechaza una firma con otro secreto o un cuerpo alterado", () => {
    const header = stripe.webhooks.generateTestHeaderString({ payload, secret: "whsec_other" });
    expect(() => stripe.webhooks.constructEvent(payload, header, secret)).toThrow();
    const good = stripe.webhooks.generateTestHeaderString({ payload, secret });
    expect(() => stripe.webhooks.constructEvent(payload.replace("evt_1", "evt_2"), good, secret)).toThrow();
  });
});
