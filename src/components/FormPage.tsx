import type { ReactNode } from "react";
import Image from "next/image";
import Footage from "./Footage";

// Form pages: footage and what this is on the left (it stays put on desktop),
// the form on the right. `aside` is the piece of gear hanging over the photo.
export default function FormPage({
  title,
  intro,
  photo,
  focus = "50% 40%",
  aside,
  children,
}: {
  title: string;
  intro: ReactNode;
  photo: string;
  focus?: string;
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="-mt-16 grid lg:grid-cols-[1fr_1fr] xl:grid-cols-[6fr_5fr]">
      <Footage
        drift
        radius={260}
        mediaClassName="lg:[clip-path:inset(0_2px_0_0)]"
        className="min-h-[70svh] lg:sticky lg:top-0 lg:h-svh lg:self-start"
        media={<Image src={photo} alt="" fill priority sizes="(min-width: 1024px) 55vw, 100vw" className="object-cover" style={{ objectPosition: focus }} />}
      >
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 lg:-right-px bg-[linear-gradient(#070919b3,transparent_30%,#07091966_55%,#070919)] lg:bg-[linear-gradient(#070919b3,transparent_30%,#07091966_55%,#070919),linear-gradient(90deg,transparent_60%,#070919)]"
        />
        {aside && <div className="absolute right-[12%] top-24 hidden lg:block">{aside}</div>}
        <div className="absolute inset-x-0 bottom-0 px-[clamp(1.25rem,3.2vw,3.25rem)] pb-8 lg:pb-12">
          <h1 className="title-xl !text-[clamp(3.5rem,7.6vw,8rem)]">{title}</h1>
          <div className="lede mt-5 space-y-2">{intro}</div>
        </div>
      </Footage>
      <div className="min-w-0 px-[clamp(1.25rem,3.2vw,3.25rem)] pb-24 pt-10 lg:pt-28">
        <div className="mx-auto max-w-2xl">{children}</div>
      </div>
    </div>
  );
}
