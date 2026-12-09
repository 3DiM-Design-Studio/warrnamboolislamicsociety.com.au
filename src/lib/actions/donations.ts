"use server";

import { refresh } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { dbError, fail, ok } from "@/lib/actions/helpers";
import { receiptNumber, sendDonationReceipt } from "@/lib/receipt-email";
import { stripe } from "@/lib/stripe";
import type { ActionState } from "@/lib/types";
import { isEmail } from "@/lib/validate";

export async function deleteDonation(id: string): Promise<ActionState> {
  const { supabase } = await requireAdmin();
  const { error } = await supabase.from("donations").delete().eq("id", id);
  if (error) return fail(dbError(error));
  refresh();
  return ok("Donation deleted");
}

/** Sends the thank-you receipt again, for a donor whose email was not sent the first time. */
export async function resendDonationReceipt(id: string): Promise<ActionState> {
  const { supabase } = await requireAdmin();
  const { data: d, error } = await supabase
    .from("donations")
    .select("donor_name,email,amount_cents,frequency,anonymous,wants_receipt,submitted_date,payment_intent,invoice_id")
    .eq("id", id)
    .maybeSingle();
  if (error || !d) return fail("That donation could not be found.");
  if (!d.wants_receipt) return fail("This donor did not ask for a receipt, so none was sent.");
  if (!d.email || !isEmail(d.email)) return fail("This donation has no valid email address to send to.");

  const sent = await sendDonationReceipt({
    to: d.email,
    name: d.donor_name || "Friend",
    amountCents: d.amount_cents,
    date: d.submitted_date,
    monthly: d.frequency === "monthly",
    receiptNo: receiptNumber(d.payment_intent, d.invoice_id),
  });
  if (!sent) return fail("The receipt could not be sent. Please check the email settings and try again.");
  return ok(`Receipt sent to ${d.email}`);
}

/** Stops a monthly gift: Stripe takes no more payments. Past payments stay in the list. */
export async function stopMonthlyGift(id: string): Promise<ActionState> {
  const { supabase } = await requireAdmin();
  const { data: d, error } = await supabase.from("donations").select("frequency,subscription_id").eq("id", id).maybeSingle();
  if (error || !d) return fail("That donation could not be found.");
  if (d.frequency !== "monthly" || !d.subscription_id) {
    return fail("This gift has no monthly plan saved here. Please stop it in the Stripe dashboard (Customers, then the subscription).");
  }
  try {
    await stripe.subscriptions.cancel(d.subscription_id);
  } catch (e) {
    // "resource_missing" means Stripe already has it stopped: just update our list.
    if ((e as { code?: string }).code !== "resource_missing") {
      console.error("Could not stop monthly gift", d.subscription_id, e);
      return fail("Stripe could not stop this gift. Please try again in a moment, or stop it in the Stripe dashboard.");
    }
  }
  const { error: saveError } = await supabase.from("donations").update({ monthly_stopped: true }).eq("subscription_id", d.subscription_id);
  if (saveError) return fail("The gift was stopped in Stripe, but the list could not be updated. " + dbError(saveError));
  refresh();
  return ok("Monthly gift stopped. No more payments will be taken. The donor gets an email to say so.");
}
