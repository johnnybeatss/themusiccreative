"use client";

import { motion, useMotionValue, useSpring, useTransform, useVelocity } from "framer-motion";
import { GEAR, type GearName } from "./gear";

// One piece of chrome gear on a spring. Pull it, let go, it snaps back.
export default function ChromeToy({
  name,
  height = 220,
  tilt = 0,
  className = "",
}: {
  name: GearName;
  height?: number;
  tilt?: number;
  className?: string;
}) {
  const g = GEAR[name];
  const x = useMotionValue(0);
  const vx = useVelocity(x);
  // Swings with the speed of the pull, like it has weight.
  const lean = useSpring(useTransform(vx, [-2000, 2000], [-38, 38]), {
    stiffness: 180,
    damping: 9,
  });
  const rotate = useTransform(lean, (v) => v + tilt);

  return (
    <motion.img
      aria-hidden
      alt=""
      src={g.src}
      width={g.w}
      height={g.h}
      draggable={false}
      drag
      dragSnapToOrigin
      dragElastic={0.7}
      dragConstraints={{ left: -140, right: 140, top: -120, bottom: 120 }}
      dragTransition={{ bounceStiffness: 260, bounceDamping: 9 }}
      whileDrag={{ scale: 1.06 }}
      style={{ x, rotate, height, width: (height * g.w) / g.h }}
      className={`grab pan-y relative z-10 max-w-none ${className}`}
    />
  );
}
