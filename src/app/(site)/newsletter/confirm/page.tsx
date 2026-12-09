import { Suspense } from "react";
import { ConfirmSubscribeForm } from "@/components/confirm-subscribe-form";
import { PageShell } from "@/components/page-shell";

export const metadata = { title: "Confirm your email", robots: { index: false, follow: false } };

export default function ConfirmSubscribePage() {
  return (
    <PageShell title="Confirm your email." crumb="Confirm">
      <Suspense fallback={null}>
        <ConfirmSubscribeForm />
      </Suspense>
    </PageShell>
  );
}
