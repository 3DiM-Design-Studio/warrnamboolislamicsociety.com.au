"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";

// A button, not an automatic action, so an email scanner opening the link cannot confirm anyone.
export function ConfirmSubscribeForm() {
  const token = useSearchParams().get("t") ?? "";
  const [status, setStatus] = useState<"idle" | "working" | "done" | "error">("idle");

  async function confirm() {
    setStatus("working");
    try {
      const res = await fetch("/api/subscribe/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      setStatus(res.ok ? "done" : "error");
    } catch {
      setStatus("error");
    }
  }

  if (!token) return <p className="text-muted">This link is not valid. Please use the button in the email we sent you.</p>;
  if (status === "done") {
    return (
      <div className="max-w-md space-y-4">
        <p role="status" className="rounded-2xl bg-card p-5 text-lg font-medium">
          Thank you, you are subscribed. We will email you about our events and news, InshaAllah. Every email has an Unsubscribe link.
        </p>
        <Link href="/events" className="link-fx font-semibold">
          See upcoming events
        </Link>
      </div>
    );
  }
  return (
    <div className="max-w-md space-y-4">
      <p className="text-lg">Press the button to get event and news emails from Warrnambool Islamic Society.</p>
      <button
        type="button"
        onClick={confirm}
        disabled={status === "working"}
        className="rounded-full bg-brand-gradient px-6 py-3 font-semibold text-brand-dark transition-[filter] hover:brightness-95 disabled:opacity-60"
      >
        {status === "working" ? "Please wait..." : "Yes, send me updates"}
      </button>
      {status === "error" && <p role="alert" className="text-sm text-red-700">Something went wrong, or this link is no longer valid. Please sign up again from the bottom of any page.</p>}
    </div>
  );
}
