import Link from "next/link";

// Switches between the task board and the tabling quota.
export default function DelegationTabs({ active }: { active: "tasks" | "tabling" }) {
  const tab = (href: string, key: "tasks" | "tabling", text: string) => (
    <Link
      href={href}
      aria-current={active === key ? "page" : undefined}
      className={`rounded-full px-4 py-1.5 text-xs font-semibold uppercase tracking-wide transition-colors ${
        active === key ? "bg-gold text-white" : "text-steel-light hover:text-ivory"
      }`}
    >
      {text}
    </Link>
  );
  return (
    <nav aria-label="Delegation sections" className="mt-6 inline-flex rounded-full border border-navy-800 bg-navy-950 p-1">
      {tab("/eboard/delegation", "tasks", "Tasks")}
      {tab("/eboard/delegation/tabling", "tabling", "Tabling")}
    </nav>
  );
}
