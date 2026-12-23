import { photoThumb } from "@/lib/photoFrame";

// Square E-Board picture for hub lists, framed the same way as the Team page.
export default function MemberPhoto({ url, name, className = "h-16 w-16" }: { url: string | null | undefined; name: string; className?: string }) {
  if (!url) {
    return (
      <span aria-hidden className={`flex shrink-0 items-center justify-center bg-navy-800 font-display text-2xl text-steel-light ${className}`}>
        {name.charAt(0).toUpperCase()}
      </span>
    );
  }
  return (
    <span className={`block shrink-0 overflow-hidden ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img loading="lazy" decoding="async" src={url} alt="" draggable={false} className="h-full w-full object-cover object-top" style={photoThumb(url)} />
    </span>
  );
}
