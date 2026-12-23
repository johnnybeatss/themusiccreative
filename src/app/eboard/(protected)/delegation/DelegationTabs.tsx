import Link from "next/link";

// Switches between the task board and the tabling quota.
export default function DelegationTabs({ active }: { active: "tasks" | "tabling" }) {
  const tab = (href: string, key: "tasks" | "tabling", text: string) => (
    <Link
      href={href}
      aria-current={active === key ? "page" : undefined}
      className="pad pad-sm"
    >
      {text}
    </Link>
  );
  return (
    <nav aria-label="Delegation sections" className="mt-6 flex gap-2">
      {tab("/eboard/delegation", "tasks", "Tasks")}
      {tab("/eboard/delegation/tabling", "tabling", "Tabling")}
    </nav>
  );
}
