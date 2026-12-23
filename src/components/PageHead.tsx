import type { ReactNode } from "react";
import Image from "next/image";
import ChromeToy from "./play/ChromeToy";
import Footage from "./Footage";
import { breakable } from "@/lib/breakable";
import type { GearName } from "./play/gear";

// Page opener shared by every inner page: club footage behind the title, and
// one piece of chrome gear you can pull on.
export default function PageHead({
  title,
  children,
  photo,
  focus = "50% 40%",
  gear,
  gearHeight = 230,
  tilt = 8,
  back,
  long,
}: {
  title: string;
  // Link shown above the title on detail pages.
  back?: ReactNode;
  // Event and battle names run long, so they're set a step smaller.
  long?: boolean;
  children?: ReactNode;
  photo: string;
  focus?: string;
  gear?: GearName;
  gearHeight?: number;
  tilt?: number;
}) {
  return (
    <Footage
      drift
      radius={260}
      className="-mt-16"
      media={<Image src={photo} alt="" fill priority sizes="100vw" className="object-cover" style={{ objectPosition: focus }} />}
    >
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[linear-gradient(#070919b3,#07091926_35%,#070919)]" />
      <header className="wrap relative flex min-h-[min(34rem,74svh)] items-end justify-between gap-8 pb-12 pt-28">
        <div className="min-w-0">
          {back && <div className="mb-4">{back}</div>}
          <h1 className={`title-xl break-words ${long ? "!text-[clamp(3rem,7.4vw,7.5rem)]" : ""}`}>{breakable(title)}</h1>
          {children && <div className="lede mt-5">{children}</div>}
        </div>
        {gear && (
          <div className="hidden shrink-0 pr-6 lg:block">
            <ChromeToy name={gear} height={gearHeight} tilt={tilt} />
          </div>
        )}
      </header>
    </Footage>
  );
}
