import type { Metadata } from "next";
import DjBookingForm from "./DjBookingForm";
import { pageOpenGraph } from "@/lib/pageMetadata";
import FormPage from "@/components/FormPage";
import ScratchDisc from "@/components/play/ScratchDisc";

const TITLE = "DJ Sign-Up";
const DESCRIPTION =
  "Sign up to DJ for The Music Creative @ FIU — join the roster we call on for future club events.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: {
    canonical: "/dj-booking",
  },
  ...pageOpenGraph(TITLE, DESCRIPTION, "/dj-booking"),
};

export default function DjBookingPage() {
  return (
    <FormPage
      title="DJ for us"
      intro={<p>Want to DJ one of our events? Get on the list and we&apos;ll reach out when a night fits your sound.</p>}
      aside={<ScratchDisc className="w-full max-w-sm" />}
    >
      <DjBookingForm />
    </FormPage>
  );
}
