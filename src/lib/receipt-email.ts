import { arabicTitle, amountBar, BRAND, button, contactBlock, detailTable, emailLayout, heading, kicker, note, paragraph, quoteBox } from "@/lib/email-template";
import { mailConfigured, sendMail } from "@/lib/mail";
import { charity } from "@/content/site";

export type ReceiptDetails = {
  to: string;
  name: string;
  amountCents: number;
  date: string; // YYYY-MM-DD, Melbourne day
  monthly: boolean;
  receiptNo: string;
};

const HADITH = "Whoever spends a pair of something in the way of Allah will be called from the gates of Paradise.";
const HADITH_SOURCE = "Sahih al-Bukhari 2841, Sahih Muslim 1027";

/** The receipt number printed on the email. The same payment always gives the same number. */
export function receiptNumber(paymentIntent?: string | null, invoice?: string | null) {
  return "WIS-" + (paymentIntent ?? invoice ?? "").replace(/^(pi_|in_)/, "").slice(-8).toUpperCase();
}

// Shown only on monthly gifts, so the donor knows what to expect.
const MONTHLY_TITLE = "How your monthly gift works";
// STRIPE_PORTAL_URL is the "customer portal" link from Stripe. When it is set, donors can stop or change their gift themselves.
const PORTAL_URL = () => process.env.STRIPE_PORTAL_URL?.trim() || "";
const monthlySteps = () => [
  "The same amount is taken from your card automatically, once a month, on about this day.",
  "You do not need to do anything. We email you a receipt like this each time.",
  PORTAL_URL()
    ? "You can stop your monthly gift or change your card at any time with the button below. You can also reply to this email."
    : "To change the amount or stop your monthly gift at any time, just reply to this email.",
];

const money = (cents: number) => `A$${(cents / 100).toFixed(2)}`;
const longDate = (d: string) =>
  new Intl.DateTimeFormat("en-AU", { timeZone: "UTC", day: "numeric", month: "long", year: "numeric" }).format(new Date(`${d}T12:00:00Z`));

/** The thank-you receipt, built from the website's shared email template. Plain text is included for mail apps that do not show HTML. */
export function receiptEmail(r: ReceiptDetails) {
  const first = r.name.trim().split(/\s+/)[0] || "friend";
  const type = r.monthly ? "Monthly gift" : "One-time gift";
  const amount = money(r.amountCents);

  const html = emailLayout(
    [
      arabicTitle("جزاك الله خيرًا"),
      heading("Jazakallah Khair for your donation"),
      paragraph(`Dear ${first}, your gift to the society has been received.`),
      amountBar("Amount received", amount),
      detailTable([
        ["Receipt number", r.receiptNo],
        ["Date", longDate(r.date)],
        ["Donation type", type],
        ["Given to", BRAND.name],
        ["Registered charity", `${charity.legalName}, ABN ${charity.abn}`],
        ["Name on receipt", r.name],
      ]),
      ...(r.monthly ? [kicker(MONTHLY_TITLE), ...monthlySteps().map((t, i) => paragraph(`${i + 1}. ${t}`)), ...(PORTAL_URL() ? [button(PORTAL_URL(), "Manage or stop my monthly gift")] : [])] : []),
      quoteBox(HADITH, HADITH_SOURCE),
      note("Keep this email for your records. If you need a tax receipt, reply to this email or contact the committee."),
      contactBlock(),
    ].join("\n"),
  );

  const text = [
    "Jazakallah Khair for your donation",
    "",
    `Dear ${first}, your gift to the society has been received.`,
    "",
    `Amount received: ${amount}`,
    `Receipt number: ${r.receiptNo}`,
    `Date: ${longDate(r.date)}`,
    `Donation type: ${type}`,
    `Given to: ${BRAND.name}`,
    `Registered charity: ${charity.legalName}, ABN ${charity.abn}`,
    `Name on receipt: ${r.name}`,
    "",
    ...(r.monthly ? [MONTHLY_TITLE, ...monthlySteps().map((t, i) => `${i + 1}. ${t}`), ...(PORTAL_URL() ? [`Manage or stop: ${PORTAL_URL()}`] : []), ""] : []),
    `"${HADITH}"`,
    HADITH_SOURCE,
    "",
    `Email: ${BRAND.email}`,
    `Phone: ${BRAND.phone}`,
    `Website: ${BRAND.website}`,
  ].join("\n");

  return { html, text };
}

/** Sends the thank-you receipt. Never throws: an email problem must not undo a saved donation. */
export async function sendDonationReceipt(r: ReceiptDetails): Promise<boolean> {
  if (!mailConfigured()) return false;
  try {
    const { html, text } = receiptEmail(r);
    await sendMail({
      to: r.to,
      subject: `Thank you for your donation, ${r.name.split(/\s+/)[0] || "friend"}`,
      html,
      text,
      replyTo: BRAND.email,
    });
    return true;
  } catch (e) {
    console.error("Donation receipt email failed", e);
    return false;
  }
}

/** Tells a donor their monthly gift has stopped (whether they or the committee stopped it). Never throws. */
export async function sendMonthlyStoppedEmail(r: { to: string; name: string; amountCents: number }): Promise<boolean> {
  if (!mailConfigured()) return false;
  const first = r.name.trim().split(/\s+/)[0] || "friend";
  const amount = money(r.amountCents);
  try {
    await sendMail({
      to: r.to,
      subject: "Your monthly gift has been stopped",
      html: emailLayout(
        [
          heading("Your monthly gift has stopped"),
          paragraph(`Dear ${first}, your monthly gift of ${amount} to ${BRAND.name} has been stopped. No more payments will be taken from your card.`),
          paragraph("Thank you for everything you have given. Jazakallah Khair."),
          note(`If this was a mistake, or you would like to start again, you can do it any time on ${BRAND.website.replace(/^https?:\/\//, "")}/donate or reply to this email.`),
          contactBlock(),
        ].join("\n"),
      ),
      text: `Dear ${first}, your monthly gift of ${amount} to ${BRAND.name} has been stopped. No more payments will be taken from your card.\n\nThank you for everything you have given. Jazakallah Khair.\n\nIf this was a mistake, or you would like to start again, visit ${BRAND.website}/donate or reply to this email.\n\nEmail: ${BRAND.email}\nPhone: ${BRAND.phone}`,
      replyTo: BRAND.email,
    });
    return true;
  } catch (e) {
    console.error("Monthly stopped email failed", e);
    return false;
  }
}
