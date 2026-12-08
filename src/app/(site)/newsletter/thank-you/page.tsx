import type { Metadata } from "next";
import { ThankYouView } from "@/components/thank-you-view";

export const metadata: Metadata = { title: "You are subscribed", robots: { index: false, follow: false } };

// Shown right after someone signs up with the email box in the footer.
export default function NewsletterThankYou() {
  return (
    <div className="flex min-h-[calc(100dvh-13rem)] items-center px-4 py-8 sm:min-h-[calc(100dvh-9.5rem)] sm:py-12">
      <ThankYouView
        title="Thank you, you are subscribed"
        message="We will email you about our events and news, InshaAllah. Every email has an Unsubscribe link if you change your mind."
        back={{ href: "/events", label: "See upcoming events" }}
      />
    </div>
  );
}
