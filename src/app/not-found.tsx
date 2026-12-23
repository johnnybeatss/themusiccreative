import type { Metadata } from "next";
import Link from "next/link";
import ScratchDisc from "@/components/play/ScratchDisc";

export const metadata: Metadata = {
  title: "Page Not Found",
  robots: { index: false },
};

export default function NotFound() {
  return (
    <div className="wrap grid items-center gap-12 py-16 sm:py-24 md:grid-cols-2">
      <div>
        <h1 className="title-xl">This track doesn&apos;t exist</h1>
        <p className="lede mt-5 text-steel-light">
          The page moved or never dropped. Give the disc a spin, then try one of these.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/" className="key">
            Go home
          </Link>
          <Link href="/events" className="key key-navy">
            See events
          </Link>
          <Link href="/join" className="key key-navy">
            Join the club
          </Link>
        </div>
      </div>
      <ScratchDisc className="mx-auto w-full max-w-md" />
    </div>
  );
}
