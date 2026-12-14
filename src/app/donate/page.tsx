import type { Metadata } from "next";
import { pageOpenGraph } from "@/lib/pageMetadata";
import DonateForm from "./DonateForm";

const TITLE = "Donate";
const DESCRIPTION =
  "Support The Music Creative @ FIU. Donations fund free events, workshops and gear for student artists.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/donate" },
  ...pageOpenGraph(TITLE, DESCRIPTION, "/donate"),
};

export default function DonatePage() {
  return (
    <div>
      <h1 className="font-display text-3xl tracking-wide text-ivory">DONATE</h1>
      <div className="mt-2 h-1 w-16 bg-gold" />
      <p className="mt-4 max-w-lg text-sm text-steel-light">
        The Music Creative runs free events, workshops and sessions for student
        artists at FIU. Every dollar goes back into the community.
      </p>
      <DonateForm />
    </div>
  );
}
