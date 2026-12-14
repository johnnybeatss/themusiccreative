import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Thank you",
  robots: { index: false },
};

export default function DonateThanksPage() {
  return (
    <div>
      <h1 className="font-display text-3xl tracking-wide text-ivory">THANK YOU</h1>
      <div className="mt-2 h-1 w-16 bg-gold" />
      <p className="mt-4 max-w-lg text-sm text-steel-light">
        Your donation went through. Stripe will email your receipt. We appreciate
        you supporting student artists at FIU.
      </p>
      <Link
        href="/events"
        className="mt-6 inline-flex rounded-full border border-gold px-5 py-2.5 text-sm font-semibold uppercase tracking-wide text-accent transition-colors hover:bg-gold hover:text-white"
      >
        See upcoming events
      </Link>
    </div>
  );
}
