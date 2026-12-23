import type { Metadata } from "next";
import JoinForm from "./JoinForm";
import { pageOpenGraph } from "@/lib/pageMetadata";
import FormPage from "@/components/FormPage";
import ChromeToy from "@/components/play/ChromeToy";
import Link from "next/link";

const TITLE = "Join";
const DESCRIPTION =
  "Join The Music Creative @ FIU — a student-led community for producers, artists, DJs, songwriters, and music industry pros.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: {
    canonical: "/join",
  },
  ...pageOpenGraph(TITLE, DESCRIPTION, "/join"),
};

export default function JoinPage() {
  return (
    <FormPage
      photo="/footage/circle.webp"
      focus="50% 35%"
      title="Join The Music Creative"
      intro={
        <>
          <p>Fill this out and we&apos;ll be in touch. It takes less than five minutes.</p>
          <p>
            Want to help run the club?{" "}
            <Link href="/join-team" className="link">
              Apply for the E-Board
            </Link>{" "}
            instead.
          </p>
        </>
      }
      aside={<ChromeToy name="mic-vintage" height={300} tilt={-10} />}
    >
      <JoinForm />
    </FormPage>
  );
}
