"use client";

import { useState } from "react";
import HoneypotFields from "./HoneypotFields";
import { HONEYPOT_FIELD, STARTED_AT_FIELD } from "@/lib/formGuard";

// Compact footer signup form. Posts straight to /api/newsletter/subscribe,
// which adds the email to the Resend Contacts audience — that's the whole
// mailing list, no separate database table.
export default function NewsletterForm() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">(
    "idle"
  );
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setStatus("sending");
    setError("");

    try {
      const res = await fetch("/api/newsletter/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          [HONEYPOT_FIELD]: fd.get(HONEYPOT_FIELD) ?? "",
          [STARTED_AT_FIELD]: fd.get(STARTED_AT_FIELD) ?? "",
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        setStatus("error");
        setError(data.error ?? "Something went wrong. Try again.");
        return;
      }

      setStatus("sent");
      setEmail("");
    } catch {
      setStatus("error");
      setError("Something went wrong. Try again.");
    }
  }

  if (status === "sent") {
    return (
      <p role="status" className="text-lg font-semibold">
        You&apos;re on the list.
      </p>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="relative w-full max-w-md">
      <HoneypotFields />
      <label htmlFor="newsletter-email" className="label">
        Get the week&apos;s events by email
      </label>
      <div className="mt-1 flex items-end gap-4">
        <input
          id="newsletter-email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@email.com"
          className="field !border-ivory/60 placeholder:!text-ivory/70 focus:!border-ivory focus:!shadow-[0_1px_0_#eef0ff]"
        />
        <button type="submit" disabled={status === "sending"} className="key key-ivory shrink-0">
          {status === "sending" ? "Adding..." : "Sign up"}
        </button>
      </div>
      {status === "error" && (
        <p role="alert" className="mt-2 text-ivory">
          {error}
        </p>
      )}
    </form>
  );
}
