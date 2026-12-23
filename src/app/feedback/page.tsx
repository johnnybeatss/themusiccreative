import type { Metadata } from "next";
import FeedbackForm from "./FeedbackForm";
import { pageOpenGraph } from "@/lib/pageMetadata";
import FormPage from "@/components/FormPage";
import ChromeToy from "@/components/play/ChromeToy";

const TITLE = "Feedback";
const DESCRIPTION =
  "Share ideas, likes, and dislikes with The Music Creative @ FIU E-Board — help shape what the club does next.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: {
    canonical: "/feedback",
  },
  ...pageOpenGraph(TITLE, DESCRIPTION, "/feedback"),
};

export default function FeedbackPage() {
  return (
    <FormPage
      photo="/footage/panel.webp"
      focus="50% 60%"
      title="Tell us what to fix"
      intro={
        <p>
          What events do you want? What&apos;s working, what isn&apos;t? This goes straight to the E-Board and is
          never posted publicly.
        </p>
      }
      aside={<ChromeToy name="mic-handheld" height={300} tilt={24} />}
    >
      <FeedbackForm />
    </FormPage>
  );
}
