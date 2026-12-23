const STYLES: Record<string, string> = {
  "Not started": "text-steel-light",
  "In progress": "text-accent",
  Done: "",
};

export default function StatusPill({ status }: { status: string }) {
  const style = STYLES[status] ?? "text-steel-light";
  return (
    <span
      className={`tag shrink-0 ${style}`}
    >
      {status}
    </span>
  );
}
