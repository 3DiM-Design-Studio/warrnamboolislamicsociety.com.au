"use client";

import { useEffect } from "react";
import { Button, Card } from "@/components/admin/ui";

// Shown inside the admin panel when one page cannot load. The menu stays, so the committee can go to another page.
export default function AdminError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    // The details stay in the server logs (found with this code); the committee only sees a plain message.
    console.error("Admin page failed", error.digest ?? "");
  }, [error]);
  return (
    <Card>
      <h2 className="text-lg font-bold">This page could not load</h2>
      <p className="mt-2 max-w-xl text-[15px] leading-relaxed text-muted">
        Nothing you saved has been lost. Please try again. If it keeps happening, tell the person who looks after the website{error.digest ? ` and give them this code: ${error.digest}` : ""}.
      </p>
      <div className="mt-4">
        <Button variant="primary" onClick={reset}>
          Try again
        </Button>
      </div>
    </Card>
  );
}
