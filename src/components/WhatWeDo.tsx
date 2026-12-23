"use client";

import { useState } from "react";
import Image from "next/image";
import Footage from "./Footage";

const THINGS = [
  {
    name: "DJ workshops",
    img: "/footage/dj.webp",
    alt: "A student in headphones mixing on a Pioneer controller in a classroom",
    text: "Decks on the table and someone showing you how they work. Never touched one? That's who it's for.",
  },
  {
    name: "Studio camps",
    img: "/footage/circle.webp",
    alt: "Four people around a table with a guitar and a microphone",
    text: "We take over a real studio in Miami for the day and fill it with people making songs.",
  },
  {
    name: "Guest speakers",
    img: "/footage/panel.webp",
    alt: "Two guests talking to a room of students",
    text: "Songwriters and artists come to campus, talk about how they work and take your questions.",
  },
  {
    name: "Live shows",
    img: "/footage/band.webp",
    alt: "A band playing to a crowd under blue stage lights",
    text: "Battles of the bands, beat showcases, DJ sets. Come to play one or just to watch.",
  },
];

// Point at a name and its picture fills the frame.
export default function WhatWeDo() {
  const [on, setOn] = useState(0);
  return (
    <div className="grid items-center gap-y-8 lg:grid-cols-[1fr_1fr] lg:gap-x-[6vw]">
      <Footage
        radius={240}
        mediaClassName="melt-r melt-stacked"
        className="h-[88vw] max-h-[34rem] sm:h-[60vw] lg:h-[min(58rem,100svh)] lg:max-h-none"
        media={THINGS.map((t, i) => (
          <Image
            key={t.name}
            src={t.img}
            alt={i === on ? t.alt : ""}
            aria-hidden={i !== on}
            fill
            sizes="(min-width: 1024px) 50vw, 100vw"
            className={`object-cover object-[50%_12%] transition-opacity duration-500 lg:object-center ${i === on ? "opacity-100" : "opacity-0"}`}
          />
        ))}
      />
      <div className="px-[clamp(1.25rem,3.2vw,3.25rem)] lg:pl-0">
        <h2 className="lede text-steel-light">Most weeks there&apos;s one of these.</h2>
        <ul className="mt-5">
          {THINGS.map((t, i) => (
            <li key={t.name}>
              <button
                type="button"
                aria-expanded={i === on}
                onClick={() => setOn(i)}
                onPointerEnter={(e) => e.pointerType === "mouse" && setOn(i)}
                onFocus={() => setOn(i)}
                className={`title-xl block w-full py-1.5 text-left !text-[clamp(3.25rem,7.2vw,7.25rem)] transition-colors duration-200 ${
                  i === on ? "text-ivory" : "text-gold-light"
                }`}
              >
                {t.name}
              </button>
              <div className={`grid transition-[grid-template-rows] duration-300 ease-out ${i === on ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
                <p className="lede overflow-hidden" aria-hidden={i !== on}>
                  <span className="block pb-5 pt-1">{t.text}</span>
                </p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
