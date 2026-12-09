import type Stripe from "stripe";
import { detailTable, emailLayout, heading, note } from "@/lib/email-template";
import { sendMail } from "@/lib/mail";
import { stripe } from "@/lib/stripe";
import { createAdminClient } from "@/lib/supabase/admin";
import { createAnonClient, hasSupabase } from "@/lib/supabase/anon";

// Saves a paid membership to the admin's Members list, once per payment (the payment id is unique).
// Used by BOTH the thank-you page (confirm route) and the Stripe webhook, so a member is saved even if they
// close the tab right after paying. Whoever arrives second finds the row already there and does nothing.
// Throws if the database fails, so the webhook can ask Stripe to try again.
async function saveMember(pi: Stripe.PaymentIntent) {
  if (!hasSupabase) return;
  const md = pi.metadata;
  // Saved with the server's own key (visitors cannot add members themselves).
  const { error } = await (createAdminClient() ?? createAnonClient())
    .from("members")
    .insert({
      first_name: md.first_name ?? "",
      last_name: md.last_name ?? "",
      phone: md.phone ?? "",
      email: md.email ?? "",
      address: md.address ?? "",
      suburb: md.suburb ?? "",
      postcode: md.postcode ?? "",
      amount_cents: pi.amount,
      payment_intent: pi.id,
      spouse: md.spouse ?? "",
      children: md.children ?? "",
      // en-CA formats as YYYY-MM-DD; Melbourne time so a late-night join gets the right day.
      submitted_date: new Intl.DateTimeFormat("en-CA", { timeZone: "Australia/Melbourne" }).format(new Date()),
      status: "new",
    });
  // 23505 = this payment was already saved: nothing more to do.
  if (error && error.code !== "23505") throw new Error(error.message);
  // Ticked "Email me about events and news": join the newsletter list, but only the first time this payment is saved,
  // so someone who later unsubscribes is not added again by reopening the thank-you page.
  if (!error && md.updates === "1" && md.email) {
    // The member ticked the box themselves, so this is their own consent (no confirm email needed).
    const { error: subError } = (await createAdminClient()?.rpc("subscribe_email", { p_email: md.email })) ?? { error: { message: "no server key" } };
    if (subError) console.error("Could not subscribe new member", pi.id, subError.message);
  }
}

// Saves the member, then emails the society once. Safe to call twice for the same payment.
export async function recordMembership(paymentIntentId: string) {
  // Read the payment fresh, so the "notified" mark set by the other caller is seen.
  const pi = await stripe.paymentIntents.retrieve(paymentIntentId);
  if (pi.metadata.kind !== "membership" || pi.status !== "succeeded") return pi;
  await saveMember(pi);
  if (pi.metadata.notified !== "1") {
    // An email problem must not fail the payment. "notified" stays unset on failure, so the next call tries again.
    try {
      await sendMail({
        to: process.env.MAIL_FROM!,
        subject: "New member registration",
        html: emailLayout(
          [
            heading("New member registration"),
            detailTable([
              ["Paid", `$${(pi.amount / 100).toFixed(2)} AUD`],
              ["Member", pi.metadata.member ?? ""],
              ["Family", pi.metadata.family ?? ""],
              ["Stripe payment", pi.id],
            ]),
            note("You can also see this member in the admin panel under Members."),
          ].join("\n"),
        ),
      });
      await stripe.paymentIntents.update(pi.id, { metadata: { ...pi.metadata, notified: "1" } });
    } catch (e) {
      console.error("Membership email failed for", pi.id, e);
    }
  }
  return pi;
}
