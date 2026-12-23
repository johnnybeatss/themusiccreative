"use client";

import { useState } from "react";
import Image from "next/image";
import { motion } from "framer-motion";

const PRINTS = [
  { src: "/photos/studio-group.jpg", alt: "Club members outside Studio24 after a group workout", x: "1%", y: "4%", r: -7 },
  { src: "/photos/dj-workshop.jpg", alt: "A DJ workshop in an FIU classroom", x: "44%", y: "0%", r: 5 },
  { src: "/photos/stage-purple.jpg", alt: "A band playing under purple stage lights", x: "8%", y: "42%", r: 4 },
  { src: "/photos/concert-band.jpg", alt: "The crowd watching a live show", x: "50%", y: "44%", r: -5 },
  { src: "/photos/dj-decks.jpg", alt: "A DJ mixing on Pioneer decks at Studio24", x: "27%", y: "20%", r: -2 },
];

// Loose prints on a table. Drag them around; the one you touch comes to
// the top.
export default function PhotoPile({ className = "" }: { className?: string }) {
  const [order, setOrder] = useState(PRINTS.map((_, i) => i));
  const [area, setArea] = useState<HTMLDivElement | null>(null);
  const lift = (i: number) => setOrder((o) => [...o.filter((n) => n !== i), i]);

  return (
    <div ref={setArea} className={`relative ${className}`}>
      {PRINTS.map((p, i) => (
        <motion.div
          key={p.src}
          drag
          dragConstraints={{ current: area }}
          dragElastic={0.25}
          dragTransition={{ power: 0.18, timeConstant: 180 }}
          onPointerDown={() => lift(i)}
          whileDrag={{ scale: 1.05, rotate: p.r * 0.3 }}
          initial={false}
          animate={{ rotate: p.r }}
          transition={{ type: "spring", stiffness: 300, damping: 18 }}
          className="grab pan-y absolute aspect-[4/5] w-[46%] bg-white p-[2.2%] pb-[7%] shadow-[0_2px_3px_rgba(17,20,43,0.35),0_14px_24px_-10px_rgba(17,20,43,0.45)]"
          style={{ left: p.x, top: p.y, zIndex: order.indexOf(i) }}
        >
          <div className="relative h-full w-full overflow-hidden">
            <Image src={p.src} alt={p.alt} fill sizes="(min-width: 768px) 280px, 46vw" draggable={false} className="object-cover" />
          </div>
        </motion.div>
      ))}
    </div>
  );
}
