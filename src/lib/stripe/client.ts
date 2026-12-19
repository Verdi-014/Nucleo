import "server-only";
import Stripe from "stripe";

let stripe: Stripe | null = null;

/** Cliente de Stripe (solo servidor). null si no está configurado. */
export function getStripe(): Stripe | null {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return null;
  return (stripe ??= new Stripe(key, { maxNetworkRetries: 2, appInfo: { name: "Nucleo" } }));
}

export const PRICES = {
  monthly: process.env.STRIPE_PRICE_MONTHLY ?? "",
  yearly: process.env.STRIPE_PRICE_YEARLY ?? "",
};
/** Importes que se muestran (el cobro real lo define el precio en Stripe). */
export const DISPLAY_PRICES = {
  monthly: Number(process.env.PRO_PRICE_MONTHLY_EUR ?? 3),
  yearly: Number(process.env.PRO_PRICE_YEARLY_EUR ?? 25),
};
