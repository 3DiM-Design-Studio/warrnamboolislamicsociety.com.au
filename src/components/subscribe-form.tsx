"use client";

import { ArrowRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function SubscribeForm() {
  const router = useRouter();
  const [status, setStatus] = useState<"idle" | "sending" | "already" | "error">(
    "idle",
  );

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus("sending");
    const formEl = e.currentTarget;
    const form = new FormData(formEl);
    const email = form.get("email");
    const website = form.get("website");
    try {
      const res = await fetch("/api/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, website }),
      });
      const body = await res.json().catch(() => null);
      if (res.ok && !body?.already) {
        // A new subscriber gets the thank-you page. The button stays on "sending" while it opens.
        formEl.reset();
        router.push("/newsletter/thank-you");
        return;
      }
      setStatus(!res.ok ? "error" : "already");
    } catch {
      setStatus("error");
    }
  }

  if (status === "already") {
    return (
      <p className="font-medium">
        This email is already subscribed here. You will keep getting our
        updates, InshaAllah.
      </p>
    );
  }

  return (
    <form onSubmit={onSubmit}>
      <label htmlFor="newsletter-email" className="mb-1 block text-sm font-medium text-brand-dark/80">
        Your email address
      </label>
      <input name="website" type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 opacity-0" />
      <div className="flex items-center border-b border-brand-dark/40 pb-2 focus-within:border-brand-dark focus-within:shadow-[0_2px_0_0_var(--brand-dark)]">
        <input
          id="newsletter-email"
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder="name@example.com"
          className="w-full bg-transparent py-3 text-base outline-none placeholder:text-brand-dark/50"
        />
        <button
          aria-label="Subscribe"
          disabled={status === "sending"}
          className="grid size-11 shrink-0 place-items-center text-lg disabled:opacity-50"
        >
          <ArrowRight className="size-5" aria-hidden />
        </button>
      </div>
      {status === "error" && (
        <p className="mt-2 text-sm text-red-700">
          Something went wrong. Please try again.
        </p>
      )}
    </form>
  );
}
