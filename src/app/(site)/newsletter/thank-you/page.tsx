import type { Metadata } from "next";
import { ThankYouView } from "@/components/thank-you-view";

export const metadata: Metadata = { title: "Check your email", robots: { index: false, follow: false } };

// Shown right after someone signs up with the email box in the footer.
export default function NewsletterThankYou() {
  return (
    <div className="flex min-h-[calc(100dvh-13rem)] items-center px-4 py-8 sm:min-h-[calc(100dvh-9.5rem)] sm:py-12">
      <ThankYouView
        title="Please check your email"
        message="We have sent you an email. Press the button inside it to confirm, and you will start getting our events and news, InshaAllah. If you do not see it, look in your spam folder."
        back={{ href: "/events", label: "See upcoming events" }}
      />
    </div>
  );
}
