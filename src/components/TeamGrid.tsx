import Image from "next/image";
import { Instagram, Linkedin } from "lucide-react";
import Footage from "./Footage";
import { photoFrame } from "@/lib/photoFrame";

export type TeamMember = {
  id: string;
  name: string;
  role: string;
  bio: string | null;
  photo_url: string | null;
  instagram_url?: string | null;
  linkedin_url?: string | null;
};

// Names are stored as: Johnny Sanford — "johnnybeatss"
export function splitName(raw: string) {
  const [name, alias] = raw.split(/\s+[—–-]\s+/, 2);
  return { name: name.trim(), alias: alias?.replace(/["“”]/g, "").trim() };
}

export default function TeamGrid({ members }: { members: TeamMember[] }) {
  return (
    <ul className="grid gap-x-[clamp(1.25rem,3vw,3.5rem)] gap-y-16 sm:grid-cols-2 lg:grid-cols-3">
      {members.map((m, i) => {
        const { name, alias } = splitName(m.name);
        return (
          // Middle column hangs lower so the wall doesn't read as a table.
          <li key={m.id} className={i % 3 === 1 ? "lg:mt-24 lg:-mb-24" : ""}>
            <Footage
              radius={200}
              className="aspect-[4/5]"
              media={
                m.photo_url ? (
                  // unoptimized: the image optimizer intermittently served
                  // stale photos for these paths, so use the raw file.
                  <Image
                    src={m.photo_url}
                    alt={name}
                    width={800}
                    height={1000}
                    unoptimized
                    draggable={false}
                    className="h-full w-full object-cover object-top"
                    style={photoFrame(m.photo_url)}
                  />
                ) : (
                  <div className="flex h-full items-center justify-center bg-navy-800 font-display text-8xl">{name.charAt(0)}</div>
                )
              }
            >
              {alias && <p className="title-md pointer-events-none absolute bottom-4 left-4">{alias}</p>}
            </Footage>
            <h2 className="title-md mt-5">{name}</h2>
            <p className="mt-1.5 text-lg text-accent">{m.role}</p>
            {m.bio && <p className="mt-4 leading-relaxed text-steel-light">{m.bio}</p>}
            {(m.instagram_url || m.linkedin_url) && (
              <div className="mt-3 flex gap-1">
                {m.instagram_url && (
                  <a href={m.instagram_url} target="_blank" rel="noreferrer" aria-label={`${name} on Instagram`} className="-ml-2 p-2 hover:text-accent">
                    <Instagram size={20} />
                  </a>
                )}
                {m.linkedin_url && (
                  <a href={m.linkedin_url} target="_blank" rel="noreferrer" aria-label={`${name} on LinkedIn`} className={`p-2 hover:text-accent ${m.instagram_url ? "" : "-ml-2"}`}>
                    <Linkedin size={20} />
                  </a>
                )}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
