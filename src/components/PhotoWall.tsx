"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ArrowLeft, ArrowRight, X } from "lucide-react";

// Photos from an event at their own shapes. Tap one to see it big, then
// arrows, arrow keys or a swipe to go through the rest.
export default function PhotoWall({ photos, name }: { photos: string[]; name: string }) {
  const [at, setAt] = useState<number | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const touch = useRef<number | null>(null);
  const open = at !== null;

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
    document.documentElement.style.overflow = open ? "hidden" : "";
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, [open]);

  const go = (by: number) => setAt((i) => (i === null ? null : (i + by + photos.length) % photos.length));
  const round = "grid size-12 place-items-center rounded-full bg-navy-800 text-ivory hover:bg-gold";

  return (
    <section aria-label={`Photos from ${name}`} className="wrap pb-24">
      <ul className={`gap-[clamp(0.5rem,1vw,1rem)] ${photos.length === 1 ? "max-w-3xl" : photos.length === 2 ? "columns-2" : "columns-2 lg:columns-3"}`}>
        {photos.map((src, i) => (
          <li key={src} className="mb-[clamp(0.5rem,1vw,1rem)] break-inside-avoid">
            <button type="button" onClick={() => setAt(i)} aria-label={`Open photo ${i + 1} of ${photos.length}`} className="block w-full overflow-hidden">
              <Image
                src={src}
                alt={`${name}, photo ${i + 1}`}
                width={1200}
                height={900}
                sizes="(min-width: 1024px) 33vw, 50vw"
                unoptimized={!src.includes("/content-photos/")}
                className="h-auto w-full transition-transform duration-500 ease-out hover:scale-[1.03]"
              />
            </button>
          </li>
        ))}
      </ul>

      <dialog
        ref={dialog}
        aria-label={`Photos from ${name}`}
        onClose={() => setAt(null)}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") go(1);
          if (e.key === "ArrowLeft") go(-1);
        }}
        onTouchStart={(e) => (touch.current = e.touches.length === 1 ? e.touches[0].clientX : null)}
        onTouchEnd={(e) => {
          if (touch.current === null) return;
          const moved = e.changedTouches[0].clientX - touch.current;
          touch.current = null;
          if (Math.abs(moved) > 50) go(moved < 0 ? 1 : -1);
        }}
        className="m-0 h-dvh max-h-none w-screen max-w-none bg-abyss text-ivory backdrop:bg-abyss"
      >
        {at !== null && (
          <div className="flex h-full flex-col">
            <button type="button" tabIndex={-1} aria-label="Close" onClick={() => setAt(null)} className="relative min-h-0 flex-1 cursor-zoom-out">
              <Image key={photos[at]} src={photos[at]} alt={`${name}, photo ${at + 1}`} fill sizes="100vw" unoptimized={!photos[at].includes("/content-photos/")} className="object-contain" />
            </button>
            <div className="wrap flex items-center justify-between gap-4 py-4">
              <p aria-live="polite" className="tabular-nums text-steel-light">
                {at + 1} of {photos.length}
              </p>
              <div className="flex gap-2">
                {photos.length > 1 && (
                  <>
                    <button type="button" aria-label="Previous photo" onClick={() => go(-1)} className={round}>
                      <ArrowLeft size={20} />
                    </button>
                    <button type="button" aria-label="Next photo" onClick={() => go(1)} className={round}>
                      <ArrowRight size={20} />
                    </button>
                  </>
                )}
                <button type="button" autoFocus aria-label="Close photos" onClick={() => setAt(null)} className={round}>
                  <X size={20} />
                </button>
              </div>
            </div>
          </div>
        )}
      </dialog>
    </section>
  );
}
