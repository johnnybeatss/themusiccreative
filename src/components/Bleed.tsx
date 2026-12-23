import type { ReactNode } from "react";
import Image from "next/image";
import Footage from "./Footage";

// Half photo, half words. The photo runs off the screen edge and melts into
// the page on the side facing the words.
export default function Bleed({
  photo,
  alt,
  flip,
  tall = "lg:min-h-[min(52rem,92svh)]",
  focus,
  children,
}: {
  photo: string;
  alt: string;
  flip?: boolean;
  tall?: string;
  focus?: string;
  children: ReactNode;
}) {
  return (
    <div className="grid items-stretch lg:grid-cols-2 lg:gap-x-[5vw]">
      <Footage
        radius={240}
        mediaClassName={flip ? "melt-l" : "melt-r"}
        className={`h-[95vw] max-h-[36rem] lg:h-auto lg:max-h-none ${tall} ${flip ? "lg:order-2" : ""}`}
        media={<Image src={photo} alt={alt} fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" style={{ objectPosition: focus }} />}
      />
      <div
        className={`relative -mt-16 self-center px-[clamp(1.25rem,3.2vw,3.25rem)] lg:mt-0 lg:py-16 ${flip ? "lg:pr-0" : "lg:pl-0"}`}
      >
        {children}
      </div>
    </div>
  );
}
