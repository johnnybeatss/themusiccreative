"use client";

import { useEffect, useRef, useState } from "react";
import ConfirmSubmitButton from "@/components/ConfirmSubmitButton";
import { PARTNER_KINDS } from "@/app/partners/kinds";
import { deletePartnerInquiry, markPartnerInquiryRead } from "./actions";

export type PartnerInquiry = {
  id: string;
  name: string;
  organization: string;
  email: string;
  kind: string;
  link: string | null;
  message: string;
  created_at: string;
  read_at: string | null;
};

// Marks itself read once it's really on screen, like DjInquiryItem.
export default function PartnerItem({ inquiry: q }: { inquiry: PartnerInquiry }) {
  const [read, setRead] = useState(!!q.read_at);
  const ref = useRef<HTMLLIElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (read || !el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setRead(true);
        markPartnerInquiryRead(q.id);
        io.disconnect();
      },
      { threshold: 0.5 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [read, q.id]);

  // Anyone can type anything in here, so only real web addresses become links.
  const href = q.link && !/\s/.test(q.link) ? (/^https?:\/\//i.test(q.link) ? q.link : /^[\w.-]+\.[a-z]{2,}(\/|$)/i.test(q.link) ? `https://${q.link}` : null) : null;

  return (
    <li ref={ref} className="row">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
        <h2 className="text-xl font-medium [overflow-wrap:anywhere]">
          {q.organization}
          <span className="tag ml-2 align-middle">{(PARTNER_KINDS.find((k) => k.value === q.kind)?.label ?? q.kind).replace(/^An? /, "").replace(/^./, (c) => c.toUpperCase())}</span>
          {!q.read_at && <span className="tag tag-new ml-2 align-middle">New</span>}
        </h2>
        <p className="text-steel-light">
          {new Date(q.created_at).toLocaleDateString("en-US", { timeZone: "America/New_York", month: "short", day: "numeric", year: "numeric" })}
        </p>
      </div>
      <p className="mt-1 text-steel-light [overflow-wrap:anywhere]">
        {q.name}, {q.email}
      </p>
      {q.link && (
        <p className="[overflow-wrap:anywhere]">
          {href ? (
            <a href={href} target="_blank" rel="noreferrer" className="link">
              {q.link}
            </a>
          ) : (
            <span className="text-steel-light">{q.link}</span>
          )}
        </p>
      )}
      <p className="mt-3 max-w-3xl whitespace-pre-wrap [overflow-wrap:anywhere]">{q.message}</p>
      <div className="mt-2 flex items-center gap-5">
        <a href={`mailto:${q.email}?subject=${encodeURIComponent("The Music Creative x " + q.organization)}`} className="act">
          Reply
        </a>
        <form action={deletePartnerInquiry}>
          <input type="hidden" name="id" value={q.id} />
          <ConfirmSubmitButton message={`Delete the message from ${q.organization}? This can't be undone.`} className="act act-danger">
            Delete
          </ConfirmSubmitButton>
        </form>
      </div>
    </li>
  );
}
