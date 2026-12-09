import { tooMany } from "@/lib/rate-limit";
import { stripe } from "@/lib/stripe";
import { isEmail } from "@/lib/validate";

type Member = {
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  address: string;
  suburb: string;
  postcode: string;
  familyMembers: string;
  spouse: string;
  children: string[];
};

const clean = (v: unknown, max = 100) =>
  String(v ?? "")
    .trim()
    .slice(0, max);

// Starts a one-off membership payment. The member's details travel on the payment's metadata so
// the society can be emailed once the payment succeeds (see /api/membership/confirm).
export async function POST(req: Request) {
  if (tooMany(req, "membership-intent", 12)) return Response.json({ error: "Too many tries. Please wait a few minutes and try again." }, { status: 429 });
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") return Response.json({ error: "Something went wrong. Please try again." }, { status: 400 });
  const dollars = Number(body.amount);
  if (!Number.isInteger(dollars) || dollars < 5 || dollars > 10000) {
    return Response.json(
      { error: "Amount must be a whole number from $5 to $10,000." },
      { status: 400 },
    );
  }
  const m: Member = {
    firstName: clean(body.firstName, 60),
    lastName: clean(body.lastName, 60),
    phone: clean(body.phone, 30),
    email: clean(body.email, 150),
    address: clean(body.address, 200),
    suburb: clean(body.suburb, 80),
    postcode: clean(body.postcode, 4),
    familyMembers: clean(body.familyMembers, 3),
    spouse: clean(body.spouse),
    children: (Array.isArray(body.children) ? body.children : [])
      .slice(0, 5)
      .map((c: unknown) => clean(c)),
  };
  if (!m.firstName || !m.lastName || !isEmail(m.email)) {
    return Response.json(
      { error: "Please enter your name and a valid email address." },
      { status: 400 },
    );
  }
  if (!m.address || !m.suburb || !/^\d{4}$/.test(m.postcode)) {
    return Response.json(
      { error: "Please enter your address, suburb and a 4-digit postcode." },
      { status: 400 },
    );
  }

  const intent = await stripe.paymentIntents.create({
    amount: dollars * 100,
    currency: "aud",
    automatic_payment_methods: { enabled: true },
    description: "Membership of Warrnambool Islamic Society",
    metadata: {
      kind: "membership",
      // "1" when the member ticked "Email me about events and news". The email is added to the newsletter list once they have paid.
      updates: body.updates === true ? "1" : "0",
      member: `${m.firstName} ${m.lastName} | ${m.email} | ${m.phone}`,
      first_name: m.firstName,
      last_name: m.lastName,
      phone: m.phone,
      email: m.email,
      address: m.address,
      suburb: m.suburb,
      postcode: m.postcode,
      spouse: m.spouse,
      children: m.children.filter(Boolean).join("; ").slice(0, 500),
      family:
        `${m.familyMembers || "-"} members | spouse: ${m.spouse || "-"} | children: ${
          m.children.filter(Boolean).join(", ") || "-"
        }`.slice(0, 500),
    },
  });
  return Response.json({ clientSecret: intent.client_secret });
}
