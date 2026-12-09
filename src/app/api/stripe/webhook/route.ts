import type Stripe from "stripe";
import { stripe } from "@/lib/stripe";
import { createAdminClient } from "@/lib/supabase/admin";
import { createAnonClient, hasSupabase } from "@/lib/supabase/anon";
import { recordMembership } from "@/lib/membership-record";
import { receiptNumber, sendDonationReceipt, sendMonthlyStoppedEmail } from "@/lib/receipt-email";
import { isEmail } from "@/lib/validate";

type Metadata = Record<string, string> | null | undefined;

// Stripe calls this every time a donation is paid: once for a one-time gift, and every month
// for a monthly gift. Each payment becomes one row in the admin's Donations list.
async function record(
  md: Metadata,
  payment: { amount: number; created: number; payment_intent?: string; invoice_id?: string; subscription_id?: string },
) {
  if (md?.kind !== "donation" || payment.amount <= 0) return;
  // Saved with the server's own key, after the payment has been checked by Stripe's signature.
  const { error } = await (createAdminClient() ?? createAnonClient())
    .from("donations")
    .insert({
      donor_name: md.donor_name ?? "",
      email: md.donor_email ?? "",
      phone: md.phone ?? "",
      amount_cents: payment.amount,
      frequency: payment.subscription_id ? "monthly" : "once",
      anonymous: md.anonymous === "yes",
      wants_receipt: md.wants_receipt !== "no",
      dedication: md.dedication ?? "",
      payment_intent: payment.payment_intent ?? null,
      subscription_id: payment.subscription_id ?? null,
      invoice_id: payment.invoice_id ?? null,
      // YYYY-MM-DD in Melbourne time, from when Stripe took the payment.
      submitted_date: new Intl.DateTimeFormat("en-CA", { timeZone: "Australia/Melbourne" }).format(new Date(payment.created * 1000)),
    });
  // 23505 = this payment was already saved (Stripe sends some messages twice): nothing to do, and no second receipt.
  if (error && error.code === "23505") return;
  if (error) throw new Error(error.message);

  // The donor asked for a receipt (the form's default is yes). Sent only once, when the gift is first saved.
  const email = (md.donor_email ?? "").trim();
  if (md.wants_receipt !== "no" && isEmail(email)) {
    const receiptNo = receiptNumber(payment.payment_intent, payment.invoice_id);
    await sendDonationReceipt({
      to: email,
      // The donor always sees their own name on their receipt; "anonymous" only hides it from the admin list.
      name: md.donor_name || "Friend",
      amountCents: payment.amount,
      date: new Intl.DateTimeFormat("en-CA", { timeZone: "Australia/Melbourne" }).format(new Date(payment.created * 1000)),
      monthly: Boolean(payment.subscription_id),
      receiptNo,
    });
  }
}

// Marks every payment of this monthly gift as stopped, and emails the donor once to say so.
async function monthlyStopped(sub: Stripe.Subscription) {
  if (sub.metadata?.kind !== "donation") return;
  const admin = createAdminClient();
  if (admin) {
    const { error } = await admin.from("donations").update({ monthly_stopped: true }).eq("subscription_id", sub.id);
    if (error) throw new Error(error.message);
  }
  const email = (sub.metadata.donor_email ?? "").trim();
  if (isEmail(email)) {
    await sendMonthlyStoppedEmail({
      to: email,
      name: sub.metadata.donor_name || "Friend",
      amountCents: sub.items.data[0]?.price?.unit_amount ?? 0,
    });
  }
}

// Updates the donation line(s) for a payment. A one-time gift is found by its payment id. A monthly payment is paid
// through an invoice, so we ask Stripe which invoice that payment belongs to.
async function updateByPayment(paymentIntent: string, values: Record<string, unknown>) {
  const admin = createAdminClient();
  if (!admin) return;
  const { data, error } = await admin.from("donations").update(values).eq("payment_intent", paymentIntent).select("id");
  if (error) throw new Error(error.message);
  if (data && data.length > 0) return;
  const found = await stripe.invoicePayments.list({ payment: { type: "payment_intent", payment_intent: paymentIntent }, limit: 1 });
  const invoice = found.data[0]?.invoice;
  const invoiceId = typeof invoice === "string" ? invoice : invoice?.id;
  if (!invoiceId) return;
  const { error: invError } = await admin.from("donations").update(values).eq("invoice_id", invoiceId);
  if (invError) throw new Error(invError.message);
}

const paymentOf = (p: string | { id: string } | null | undefined) => (typeof p === "string" ? p : (p?.id ?? ""));

export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const signature = req.headers.get("stripe-signature");
  if (!secret || !signature) return Response.json({ error: "Webhook is not set up." }, { status: 400 });

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(await req.text(), signature, secret);
  } catch {
    return Response.json({ error: "Invalid signature." }, { status: 400 });
  }
  if (!hasSupabase) return Response.json({ received: true });

  try {
    if (event.type === "payment_intent.succeeded") {
      const pi = event.data.object;
      // A paid membership is saved here too, so it is not lost if the member closes the page after paying.
      if (pi.metadata?.kind === "membership") await recordMembership(pi.id);
      await record(pi.metadata, { amount: pi.amount, created: event.created, payment_intent: pi.id });
    } else if (event.type === "charge.refunded") {
      // Money was given back (all or part). Stripe sends the total refunded so far, so a repeat does no harm.
      const charge = event.data.object;
      const pi = paymentOf(charge.payment_intent);
      if (pi) await updateByPayment(pi, { refunded_cents: charge.amount_refunded });
    } else if (event.type === "charge.dispute.created" || event.type === "charge.dispute.closed") {
      // A donor's bank asked for the money back. Marked until it is settled in our favour.
      const dispute = event.data.object;
      const pi = paymentOf(dispute.payment_intent);
      if (pi) await updateByPayment(pi, { disputed: !(event.type === "charge.dispute.closed" && dispute.status === "won") });
    } else if (event.type === "invoice.payment_failed") {
      const sub = event.data.object.parent?.subscription_details?.subscription;
      const subId = typeof sub === "string" ? sub : sub?.id;
      const admin = createAdminClient();
      if (admin && subId) {
        const { error } = await admin.from("donations").update({ monthly_problem: true }).eq("subscription_id", subId);
        if (error) throw new Error(error.message);
      }
    } else if (event.type === "customer.subscription.deleted") {
      // A monthly gift ended (donor used Stripe's portal, the committee pressed "Stop", or the card kept failing).
      await monthlyStopped(event.data.object);
    } else if (event.type === "invoice.paid") {
      const invoice = event.data.object;
      const sub = invoice.parent?.subscription_details;
      if (sub) {
        await record(sub.metadata, {
          amount: invoice.amount_paid,
          created: event.created,
          invoice_id: invoice.id,
          subscription_id: typeof sub.subscription === "string" ? sub.subscription : sub.subscription.id,
        });
        // A payment went through, so any earlier card problem is over.
        const subId = typeof sub.subscription === "string" ? sub.subscription : sub.subscription.id;
        await createAdminClient()?.from("donations").update({ monthly_problem: false }).eq("subscription_id", subId);
      }
    }
  } catch (e) {
    // A 500 makes Stripe try again later, so a short database problem does not lose a donation.
    console.error("Could not save donation", event.id, e);
    return Response.json({ error: "Could not save." }, { status: 500 });
  }
  return Response.json({ received: true });
}
