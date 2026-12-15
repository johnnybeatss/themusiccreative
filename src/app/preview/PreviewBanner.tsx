// Dev-only: marks preview pages so sample rows are never mistaken for real data.
export default function PreviewBanner({ what }: { what: string }) {
  return (
    <p className="mb-6 rounded-lg border border-amber-300/40 bg-amber-300/10 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-amber-200">
      Local preview · sample data · {what}
    </p>
  );
}
