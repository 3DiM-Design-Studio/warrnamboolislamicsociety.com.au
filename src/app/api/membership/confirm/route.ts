import { recordMembership } from "@/lib/membership-record";
import { tooMany } from "@/lib/rate-limit";
import { stripe } from "@/lib/stripe";

// Called from the thank-you page. Confirms the payment really succeeded, then saves the member and emails the
// society once (the Stripe webhook does the same, so a member is saved even if they close the page early).
export async function POST(req: Request) {
  if (tooMany(req, "membership-confirm", 40)) return Response.json({ error: "Too many tries. Please wait a few minutes." }, { status: 429 });
  let paymentIntent: unknown;
  try {
    ({ paymentIntent } = await req.json());
  } catch {
    return Response.json({ error: "Invalid payment." }, { status: 400 });
  }
  if (typeof paymentIntent !== "string" || !paymentIntent.startsWith("pi_")) {
    return Response.json({ error: "Invalid payment." }, { status: 400 });
  }
  let pi;
  try {
    pi = await stripe.paymentIntents.retrieve(paymentIntent);
  } catch {
    return Response.json({ error: "Invalid payment." }, { status: 400 });
  }
  if (pi.metadata.kind !== "membership") {
    return Response.json({ error: "Not a membership payment." }, { status: 400 });
  }
  if (pi.status !== "succeeded") {
    return Response.json({ status: pi.status });
  }
  // The payment already went through, so a saving problem must not show the member an error. The webhook retries it.
  try {
    await recordMembership(pi.id);
  } catch (e) {
    console.error("Could not save member", pi.id, e);
  }
  // Metadata starts with "First Last | email | phone"; only the name goes back to the page.
  const name = (pi.metadata.member ?? "").split("|")[0].trim();
  return Response.json({ status: "succeeded", name });
}
