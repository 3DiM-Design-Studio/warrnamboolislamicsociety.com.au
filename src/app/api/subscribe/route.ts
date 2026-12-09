import { emailLayout, heading, paragraph, button, note, BRAND } from "@/lib/email-template";
import { mailConfigured, sendMail } from "@/lib/mail";
import { tooMany } from "@/lib/rate-limit";
import { SITE_URL } from "@/lib/site-url";
import { createAdminClient } from "@/lib/supabase/admin";
import { isEmail } from "@/lib/validate";

// Footer sign-up. The address is saved as "waiting" and we email a confirm button, so nobody can sign up someone else.
// The answer is the same whether the address is new, waiting or already on the list, so it cannot be used to find out who is subscribed.
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  if (tooMany(req, "subscribe")) return Response.json({ error: "Too many tries. Please wait a few minutes and try again." }, { status: 429 });
  // Hidden "website" field: people never see it, spam bots fill it in. Pretend it worked and drop it.
  if (typeof body?.website === "string" && body.website.trim()) return Response.json({ ok: true });
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  if (!isEmail(email)) {
    return Response.json({ error: "Please enter a valid email address." }, { status: 400 });
  }
  const admin = createAdminClient();
  if (!admin || !mailConfigured()) return Response.json({ error: "Something went wrong. Please try again." }, { status: 500 });

  const { data, error } = await admin.rpc("request_subscription", { p_email: email });
  if (error || data?.result === "invalid") {
    if (error) console.error("Could not save subscriber", error.message);
    return Response.json({ error: "Something went wrong. Please try again." }, { status: error ? 500 : 400 });
  }
  if (data?.result === "send" && typeof data.token === "string") {
    const link = `${SITE_URL}/newsletter/confirm?t=${data.token}`;
    try {
      await sendMail({
        to: email,
        subject: "Please confirm your email",
        html: emailLayout(
          [
            heading("Please confirm your email"),
            paragraph("Someone, hopefully you, asked to get event and news emails from Warrnambool Islamic Society. Press the button to say yes."),
            button(link, "Yes, send me updates"),
            note("If it was not you, just ignore this email. You will not be added and nothing else will be sent."),
          ].join("\n"),
        ),
        text: `Please confirm your email.\n\nSomeone, hopefully you, asked to get event and news emails from ${BRAND.name}. To say yes, open this link:\n${link}\n\nIf it was not you, ignore this email. You will not be added.`,
        replyTo: BRAND.email,
      });
    } catch (e) {
      console.error("Confirm email failed", e);
      return Response.json({ error: "We could not send the email. Please try again in a moment." }, { status: 500 });
    }
  }
  return Response.json({ ok: true });
}
