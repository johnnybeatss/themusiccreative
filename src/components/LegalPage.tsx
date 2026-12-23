import type { ReactNode } from "react";

// Shared layout for /privacy and /terms — plain readable prose, same
// heading treatment as the rest of the site.
export function LegalPage({
  title,
  updated,
  children,
}: {
  title: string;
  updated: string;
  children: ReactNode;
}) {
  return (
    <article className="wrap pb-20 pt-12 sm:pt-20">
      <h1 className="title-xl">{title}</h1>
      <p className="mt-5 text-steel-light">Last updated {updated}</p>
      <div className="mt-12 max-w-[68ch] space-y-10 text-lg leading-relaxed text-steel-light [&_a]:text-accent [&_a]:underline [&_h2]:mb-3 [&_h2]:font-display [&_h2]:text-xl [&_h2]:tracking-tight [&_h2]:text-ivory [&_li]:ml-5 [&_li]:list-disc [&_strong]:text-ivory [&_ul]:mt-2 [&_ul]:space-y-2">
        {children}
      </div>
    </article>
  );
}
