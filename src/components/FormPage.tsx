import type { ReactNode } from "react";

// Form pages: what this is on the left, the ivory sign-up sheet on the right.
export default function FormPage({
  title,
  intro,
  aside,
  children,
}: {
  title: string;
  intro: ReactNode;
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="wrap grid gap-10 pb-20 pt-12 sm:pt-20 lg:grid-cols-[5fr_6fr] lg:gap-16">
      <div className="lg:sticky lg:top-28 lg:self-start">
        <h1 className="title-lg !text-[clamp(2.1rem,4.6vw,3.75rem)]">{title}</h1>
        <div className="lede mt-5 space-y-3 text-steel-light">{intro}</div>
        {aside && <div className="mt-12 hidden lg:block">{aside}</div>}
      </div>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
