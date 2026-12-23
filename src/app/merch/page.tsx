import type { Metadata } from "next";
import { Instagram } from "lucide-react";
import { pageOpenGraph } from "@/lib/pageMetadata";
import Image from "next/image";
import Footage from "@/components/Footage";
import ChromeToy from "@/components/play/ChromeToy";

const TITLE = "Merch";
const DESCRIPTION =
  "The Music Creative @ FIU merch line — drops coming soon. Follow @themusiccreativefiu to be first to know.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: {
    canonical: "/merch",
  },
  ...pageOpenGraph(TITLE, DESCRIPTION, "/merch"),
};

const INSTAGRAM_URL = "https://instagram.com/themusiccreativefiu";

export default function MerchPage() {
  return (
    <Footage
      drift
      radius={260}
      className="-mt-16"
      media={<Image src="/footage/band.webp" alt="" fill priority sizes="100vw" className="object-cover" style={{ objectPosition: "50% 40%" }} />}
    >
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[linear-gradient(#070919b3,#07091940_35%,#070919)]" />
      <div className="wrap relative grid min-h-[92svh] items-center gap-12 pb-16 pt-28 md:grid-cols-[7fr_5fr]">
        <div>
          <h1 className="title-xl">The first drop is on the way</h1>
          <p className="lede mt-6">
            We&apos;re still working on the merch. It gets announced on Instagram first, so follow us there
            to hear when it goes live.
          </p>
          <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer" className="key key-ivory mt-8">
            <Instagram size={20} />
            Follow @themusiccreativefiu
          </a>
        </div>
        <div className="flex justify-center">
          <ChromeToy name="guitar" height={430} tilt={14} />
        </div>
      </div>
    </Footage>
  );
}
