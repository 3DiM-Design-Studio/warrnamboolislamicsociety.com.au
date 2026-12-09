import { loadStripe, type Stripe } from "@stripe/stripe-js";

let started: Promise<Stripe | null> | null = null;
const start = () => (started ??= loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ?? ""));

let begin: () => void = () => {};

/**
 * Stripe's script is large and keeps a phone busy while it starts. It is NOT loaded when the page opens: it starts only
 * when the card field is about to be seen (see PaymentFields) or the Membership form reaches its last steps, by calling
 * startStripe(). The card field simply appears a moment later, and the page above it stays smooth.
 */
export const stripePromise: Promise<Stripe | null> = new Promise((resolve) => {
  if (typeof window === "undefined") return;
  begin = () => resolve(start());
});

export const startStripe = () => begin();
