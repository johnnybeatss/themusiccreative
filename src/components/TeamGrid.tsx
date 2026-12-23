import Image from "next/image";
import { Instagram, Linkedin } from "lucide-react";
import Laminate from "./play/Laminate";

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
function splitName(raw: string) {
  const [name, alias] = raw.split(/\s+[—–-]\s+/, 2);
  return { name: name.trim(), alias: alias?.replace(/["“”]/g, "").trim() };
}

export default function TeamGrid({ members }: { members: TeamMember[] }) {
  return (
    <ul className="grid gap-x-14 gap-y-14 lg:grid-cols-2">
      {members.map((m) => {
        const { name, alias } = splitName(m.name);
        return (
          <li key={m.id} className="grid gap-6 sm:grid-cols-[13rem_1fr] sm:gap-8">
            <div className="mx-auto w-52 sm:w-full">
              <Laminate>
                <div className="paper rounded-md p-2.5 shadow-lg">
                  <div className="aspect-[4/5] overflow-hidden rounded-[3px] bg-navy-800">
                    {m.photo_url ? (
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
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center font-display text-6xl">{name.charAt(0)}</div>
                    )}
                  </div>
                  <p className="font-display px-1 pb-1 pt-2.5 text-center text-lg leading-tight tracking-tight">
                    {alias ?? name.split(" ")[0]}
                  </p>
                </div>
              </Laminate>
            </div>
            <div className="sm:pt-[4.5rem]">
              <h2 className="title-md">{name}</h2>
              <p className="mt-1.5 font-semibold text-accent">{m.role}</p>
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
            </div>
          </li>
        );
      })}
    </ul>
  );
}
