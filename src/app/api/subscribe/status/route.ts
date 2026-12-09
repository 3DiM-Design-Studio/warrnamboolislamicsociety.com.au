import { tooMany } from "@/lib/rate-limit";
import { createAdminClient } from "@/lib/supabase/admin";
import { isEmail } from "@/lib/validate";

// Used by the Membership form: is this email already on the newsletter list? Then the form says so instead of asking again.
// Only a yes or no goes back, and tries are limited so the list cannot be searched in bulk.
export async function POST(req: Request) {
  if (tooMany(req, "subscribe-status", 20)) return Response.json({ subscribed: false }, { status: 429 });
  const body = await req.json().catch(() => null);
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  if (email.length > 200 || !isEmail(email)) return Response.json({ subscribed: false });
  const admin = createAdminClient();
  if (!admin) return Response.json({ subscribed: false });
  const { data, error } = await admin.from("subscribers").select("status").eq("email", email).maybeSingle();
  if (error) return Response.json({ subscribed: false });
  return Response.json({ subscribed: data?.status === "subscribed" });
}
