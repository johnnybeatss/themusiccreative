import type { ReactNode } from "react";
import ChromeToy from "./play/ChromeToy";
import type { GearName } from "./play/gear";

// Page opener shared by every inner page: big title, optional intro, and one
// piece of chrome gear you can pull on.
export default function PageHead({
  title,
  children,
  gear,
  gearHeight = 230,
  tilt = 8,
}: {
  title: string;
  children?: ReactNode;
  gear?: GearName;
  gearHeight?: number;
  tilt?: number;
}) {
  return (
    <header className="wrap flex items-end justify-between gap-8 pb-10 pt-12 sm:pb-14 sm:pt-20">
      <div className="min-w-0">
        <h1 className="title-xl">{title}</h1>
        {children && <div className="lede mt-5 text-steel-light">{children}</div>}
      </div>
      {gear && (
        <div className="hidden shrink-0 pr-6 md:block">
          <ChromeToy name={gear} height={gearHeight} tilt={tilt} />
        </div>
      )}
    </header>
  );
}
