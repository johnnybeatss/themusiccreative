import type { Metadata } from "next";
import JoinTeamForm from "./JoinTeamForm";
import { pageOpenGraph } from "@/lib/pageMetadata";
import FormPage from "@/components/FormPage";
import ChromeToy from "@/components/play/ChromeToy";

const TITLE = "Join The Team";
const DESCRIPTION =
  "Apply to join The Music Creative @ FIU's E-Board/leadership team.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: {
    canonical: "/join-team",
  },
  ...pageOpenGraph(TITLE, DESCRIPTION, "/join-team"),
};

export default function JoinTeamPage() {
  return (
    <FormPage
      photo="/footage/workshop.webp"
      focus="50% 40%"
      title="Help run the club"
      intro={
        <p>
          We&apos;re always looking for people to join the E-Board. Tell us about yourself, attach a resume, and
          we&apos;ll reach out if it&apos;s a fit.
        </p>
      }
      aside={<ChromeToy name="headphones" height={260} tilt={-8} />}
    >
      <JoinTeamForm />
    </FormPage>
  );
}
