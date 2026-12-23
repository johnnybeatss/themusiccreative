import Image from "next/image";
import Link from "next/link";
import Footage from "./Footage";
import Strip from "./Strip";
import { photoFrame } from "@/lib/photoFrame";
import { splitName, type TeamMember } from "./TeamGrid";

export default function Crew({ members }: { members: TeamMember[] }) {
  return (
    <Strip
      label="E-Board members"
      head={
        <div>
          <h2 className="title-lg">Come say hi to one of us</h2>
          <p className="lede mt-3 text-steel-light">
            Students run all of it.{" "}
            <Link href="/team" className="link">
              Meet the E-Board
            </Link>{" "}
            or{" "}
            <Link href="/join-team" className="link">
              apply to join them
            </Link>
            .
          </p>
        </div>
      }
    >
      {members.map((m, i) => {
        const { name, alias } = splitName(m.name);
        return (
          <li key={m.id} className={`shrink-0 self-start ${i % 2 ? "mt-14" : ""}`}>
            <Link href="/team" draggable={false} className="block w-[13.5rem] sm:w-[17rem]">
              <Footage
                radius={150}
                className="aspect-[4/5]"
                media={
                  m.photo_url ? (
                    // unoptimized: see TeamGrid
                    <Image src={m.photo_url} alt="" width={544} height={680} unoptimized draggable={false} className="h-full w-full object-cover object-top" style={photoFrame(m.photo_url)} />
                  ) : (
                    <div className="h-full bg-navy-800" />
                  )
                }
              />
              <p className="title-md mt-3">{alias ?? name}</p>
              <p className="mt-1 text-steel-light">{m.role}</p>
            </Link>
          </li>
        );
      })}
    </Strip>
  );
}
